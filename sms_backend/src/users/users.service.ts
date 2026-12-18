import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common'

import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import * as bcrypt from 'bcrypt'
import { randomInt } from 'crypto'

import { RoleId, ROLE_LABELS, UserEntity } from './entities/user.entity'
import { Student } from '../students/entities/student.entity'
import { Teacher } from '../teachers/entities/teacher.entity'
import { StudentRegisterDto } from '../auth/dto/student-register.dto'
import { CreateUserDto } from './dto/create-user.dto'
import { UpdateUserDto } from './dto/update-user.dto'
import { UpdateProfileDto } from './dto/update-profile.dto'
import { ChangePasswordDto } from './dto/change-password.dto'

const SALT_ROUNDS = 10

// Ambiguous characters (0/O, 1/l/I) are left out so generated passwords are
// easy to read from an exported sheet and type on a phone.
const PASSWORD_ALPHABET =
  'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
const PASSWORD_LENGTH = 10

function generatePassword() {
  let password = ''

  for (let i = 0; i < PASSWORD_LENGTH; i++) {
    password += PASSWORD_ALPHABET[randomInt(PASSWORD_ALPHABET.length)]
  }

  return password
}

export interface ExportedStudentCredential {
  student_id: number
  student_code: string
  full_name: string
  email: string
  username: string
  password: string
  account_status: string
  class_id: number
}

export interface StudentWithoutAccount {
  student_id: number
  student_code: string
  full_name: string
  email: string
  class_id: number
}

export interface StudentCredentialsExport {
  generated_at: string
  total_students: number
  accounts: ExportedStudentCredential[]
  missing_accounts: StudentWithoutAccount[]
}

export interface ExportedTeacherCredential {
  teacher_id: number | null
  full_name: string
  position: string
  email: string
  username: string
  password: string
  account_status: string
  role: string
}

export interface TeacherWithoutAccount {
  teacher_id: number
  full_name: string
  email: string
  position: string
}

export interface TeacherCredentialsExport {
  generated_at: string
  total_teachers: number
  accounts: ExportedTeacherCredential[]
  missing_accounts: TeacherWithoutAccount[]
}

export type SafeUser = Omit<UserEntity, 'password'> & {
  role: string
}

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name)

  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(Student)
    private readonly studentRepository: Repository<Student>,
    @InjectRepository(Teacher)
    private readonly teacherRepository: Repository<Teacher>,
  ) {}

  /**
   * Create a default administrator the first time the application starts so
   * that a fresh database is usable straight away. Credentials can be
   * overridden with ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_USERNAME.
   */
  async onModuleInit() {
    try {
      await this.seedDefaultAdmin()
    } catch (error) {
      // A missing production seeding password is a configuration error, not a
      // condition to silently ignore.
      if (
        process.env.NODE_ENV === 'production' &&
        error instanceof Error &&
        error.message.includes('ADMIN_PASSWORD')
      ) {
        throw error
      }

      this.logger.warn(
        `Could not verify the default admin account: ${
          error instanceof Error ? error.message : error
        }`,
      )
    }
  }

  private async seedDefaultAdmin() {
    const email = (process.env.ADMIN_EMAIL || 'admin@gmail.com').toLowerCase()
    const existing = await this.userRepository.findOne({ where: { email } })

    if (existing) {
      return
    }

    const userCount = await this.userRepository.count()

    if (userCount > 0) {
      return
    }

    const configuredPassword = process.env.ADMIN_PASSWORD

    if (process.env.NODE_ENV === 'production' && !configuredPassword) {
      throw new Error(
        'ADMIN_PASSWORD must be set to seed the initial administrator in production',
      )
    }

    const password = configuredPassword || 'password123'
    const username = process.env.ADMIN_USERNAME || 'admin'

    if (!configuredPassword) {
      this.logger.warn(
        'Seeding the development default admin password. Set ADMIN_PASSWORD before deployment.',
      )
    }

    const admin = this.userRepository.create({
      username,
      email,
      password: await bcrypt.hash(password, SALT_ROUNDS),
      full_name: 'System Administrator',
      role_id: 1,
      status: 'Active',
    })

    await this.userRepository.save(admin)
    this.logger.log(`Seeded default administrator account (${email})`)
  }

  toSafeUser(user: UserEntity): SafeUser {
    const {
      password: _password,
      ...safeUser
    } = user

    return {
      ...safeUser,
      role: ROLE_LABELS[safeUser.role_id] || 'staff',
    } as SafeUser
  }

  async findByEmail(email: string, includePassword = false) {
    const query = this.userRepository
      .createQueryBuilder('user')
      .where('LOWER(user.email) = LOWER(:email)', { email })

    if (includePassword) {
      query.addSelect('user.password')
    }

    return query.getOne()
  }

  async findById(id: number) {
    const user = await this.userRepository.findOne({ where: { id } })

    if (!user) {
      throw new NotFoundException('User not found')
    }

    return user
  }

  async findAll() {
    const users = await this.userRepository.find({
      order: { id: 'ASC' },
    })

    return users.map((user) => this.toSafeUser(user))
  }

  async create(createUserDto: CreateUserDto) {
    const email = createUserDto.email.trim().toLowerCase()
    const username = createUserDto.username.trim()
    const roleId = createUserDto.role_id ?? 3
    const teacherId = createUserDto.teacher_id ?? null

    if (roleId === RoleId.TEACHER && !teacherId) {
      throw new BadRequestException('Select a teacher for teacher accounts')
    }

    const teacher = teacherId
      ? await this.ensureTeacherLinkAvailable(teacherId)
      : null

    const duplicate = await this.userRepository.findOne({
      where: [{ email }, { username }],
    })

    if (duplicate) {
      throw new ConflictException(
        duplicate.email === email
          ? 'A user with this email already exists'
          : 'A user with this username already exists',
      )
    }

    const user = this.userRepository.create({
      username,
      email,
      password: await bcrypt.hash(createUserDto.password, SALT_ROUNDS),
      full_name:
        createUserDto.full_name?.trim() ||
        (teacher
          ? `${teacher.first_name} ${teacher.last_name}`.trim()
          : null),
      role_id: roleId,
      status: createUserDto.status || 'Active',
      student_id: createUserDto.student_id ?? null,
      teacher_id: teacherId,
    })

    const saved = await this.userRepository.save(user)
    return this.toSafeUser(saved)
  }

  /** A teacher profile can back only one login, just like a student record. */
  private async ensureTeacherLinkAvailable(
    teacherId: number,
    ignoreUserId?: number,
  ) {
    const teacher = await this.teacherRepository.findOne({
      where: { id: teacherId },
    })

    if (!teacher) {
      throw new BadRequestException('Teacher not found')
    }

    const linked = await this.userRepository.findOne({
      where: { teacher_id: teacherId },
    })

    if (linked && linked.id !== ignoreUserId) {
      throw new ConflictException(
        'An account is already linked to this teacher record',
      )
    }

    return teacher
  }

  /**
   * Self-service student sign-up: the supplied details must resolve to exactly
   * one active student record before an account is created for that record.
   */
  async registerStudentAccount(dto: StudentRegisterDto) {
    const studentCode = dto.student_code.trim()
    const email = dto.email.trim().toLowerCase()
    const phone = String(dto.phone).replace(/\D/g, '')
    const username = dto.username.trim()

    const candidates = await this.studentRepository
      .createQueryBuilder('student')
      .where('LOWER(student.student_code) = LOWER(:student_code)', {
        student_code: studentCode,
      })
      .getMany()

    const matches = candidates.filter(
      (student) =>
        student.email?.trim().toLowerCase() === email &&
        String(student.phone ?? '').replace(/\D/g, '') === phone,
    )

    if (matches.length !== 1) {
      throw new BadRequestException(
        'Student details do not match an active student record',
      )
    }

    const student = matches[0]

    if (student.status?.toLowerCase() !== 'active') {
      throw new BadRequestException(
        'Student details do not match an active student record',
      )
    }

    const linked = await this.userRepository.findOne({
      where: { student_id: student.id },
    })

    if (linked) {
      throw new ConflictException(
        'An account is already linked to this student record',
      )
    }

    return this.create({
      username,
      email,
      password: dto.password,
      full_name: `${student.first_name} ${student.last_name}`.trim(),
      role_id: RoleId.STUDENT,
      status: 'Active',
      student_id: student.id,
    })
  }

  /**
   * Produce a one-time credentials sheet for every student account.
   *
   * Passwords are stored as bcrypt hashes and can never be read back, so this
   * deliberately generates a fresh password for each existing student account
   * and persists its hash. Students without an account are reported separately
   * so the admin knows they still need to self-register.
   */
  async exportStudentCredentials(): Promise<StudentCredentialsExport> {
    const [students, studentAccounts] = await Promise.all([
      this.studentRepository.find({ order: { student_code: 'ASC' } }),
      this.userRepository.find({ where: { role_id: RoleId.STUDENT } }),
    ])

    const accountsByStudentId = new Map<number, UserEntity>()

    for (const account of studentAccounts) {
      if (account.student_id && !accountsByStudentId.has(account.student_id)) {
        accountsByStudentId.set(account.student_id, account)
      }
    }

    const results = await Promise.all(
      students.map(async (student) => {
        const account = accountsByStudentId.get(student.id)
        const fullName = `${student.first_name} ${student.last_name}`.trim()

        if (!account) {
          return {
            missing: {
              student_id: student.id,
              student_code: student.student_code,
              full_name: fullName,
              email: student.email,
              class_id: student.class_id,
            } satisfies StudentWithoutAccount,
          }
        }

        const password = generatePassword()
        account.password = await bcrypt.hash(password, SALT_ROUNDS)

        return {
          account,
          credential: {
            student_id: student.id,
            student_code: student.student_code,
            full_name: fullName,
            email: account.email,
            username: account.username,
            password,
            account_status: account.status,
            class_id: student.class_id,
          } satisfies ExportedStudentCredential,
        }
      }),
    )

    const accounts = results
      .map((result) => result.credential)
      .filter((credential): credential is ExportedStudentCredential =>
        Boolean(credential),
      )

    const missingAccounts = results
      .map((result) => result.missing)
      .filter((missing): missing is StudentWithoutAccount => Boolean(missing))

    const accountsToSave = results
      .map((result) => result.account)
      .filter((account): account is UserEntity => Boolean(account))

    if (accountsToSave.length > 0) {
      await this.userRepository.save(accountsToSave)
    }

    return {
      generated_at: new Date().toISOString(),
      total_students: students.length,
      accounts,
      missing_accounts: missingAccounts,
    }
  }

  /**
   * One-time teacher login export. Bcrypt hashes cannot be read back, so
   * linked accounts receive fresh passwords. Teacher profiles without an
   * account are reported separately. Head teacher accounts are included.
   */
  async exportTeacherCredentials(): Promise<TeacherCredentialsExport> {
    const [teachers, teacherAccounts] = await Promise.all([
      this.teacherRepository.find({ order: { id: 'ASC' } }),
      this.userRepository.find({
        where: [
          { role_id: RoleId.TEACHER },
          { role_id: RoleId.HEAD_TEACHER },
        ],
        order: { id: 'ASC' },
      }),
    ])

    const byTeacherId = new Map<number, UserEntity>()
    const byEmail = new Map<string, UserEntity>()

    for (const account of teacherAccounts) {
      if (account.teacher_id && !byTeacherId.has(account.teacher_id)) {
        byTeacherId.set(account.teacher_id, account)
      }

      const email = account.email?.trim().toLowerCase()
      if (email && !byEmail.has(email)) {
        byEmail.set(email, account)
      }
    }

    const accounts: ExportedTeacherCredential[] = []
    const missingAccounts: TeacherWithoutAccount[] = []
    const accountsToSave = new Map<number, UserEntity>()
    const handledAccountIds = new Set<number>()

    const resetAccount = async (account: UserEntity, teacher?: Teacher) => {
      if (handledAccountIds.has(account.id)) return
      handledAccountIds.add(account.id)

      const password = generatePassword()
      account.password = await bcrypt.hash(password, SALT_ROUNDS)
      accountsToSave.set(account.id, account)

      accounts.push({
        teacher_id: teacher?.id ?? account.teacher_id ?? null,
        full_name: teacher
          ? `${teacher.first_name} ${teacher.last_name}`.trim()
          : account.full_name || account.username,
        position: teacher?.position || ROLE_LABELS[account.role_id] || 'teacher',
        email: account.email,
        username: account.username,
        password,
        account_status: account.status,
        role: ROLE_LABELS[account.role_id] || 'teacher',
      })
    }

    for (const teacher of teachers) {
      const email = teacher.email?.trim().toLowerCase() || ''
      const account = byTeacherId.get(teacher.id) ?? byEmail.get(email)

      if (!account) {
        missingAccounts.push({
          teacher_id: teacher.id,
          full_name: `${teacher.first_name} ${teacher.last_name}`.trim(),
          email: teacher.email,
          position: teacher.position || 'teacher',
        })
        continue
      }

      await resetAccount(account, teacher)
    }

    // Teacher accounts without a matching profile still need a fresh password.
    for (const account of teacherAccounts) {
      await resetAccount(account)
    }

    if (accountsToSave.size > 0) {
      await this.userRepository.save([...accountsToSave.values()])
    }

    return {
      generated_at: new Date().toISOString(),
      total_teachers: teachers.length,
      accounts,
      missing_accounts: missingAccounts,
    }
  }

  async update(id: number, updateUserDto: UpdateUserDto) {
    const user = await this.findById(id)

    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const email = updateUserDto.email.trim().toLowerCase()
      const duplicate = await this.findByEmail(email)

      if (duplicate && duplicate.id !== id) {
        throw new ConflictException('A user with this email already exists')
      }

      user.email = email
    }

    if (updateUserDto.username) {
      user.username = updateUserDto.username.trim()
    }

    if (updateUserDto.full_name !== undefined) {
      user.full_name = updateUserDto.full_name?.trim() || null
    }

    if (updateUserDto.role_id !== undefined) {
      user.role_id = updateUserDto.role_id
    }

    if (updateUserDto.status !== undefined) {
      user.status = updateUserDto.status
    }

    if (updateUserDto.student_id !== undefined) {
      user.student_id = updateUserDto.student_id
    }

    if (updateUserDto.teacher_id !== undefined) {
      if (updateUserDto.teacher_id !== null) {
        await this.ensureTeacherLinkAvailable(updateUserDto.teacher_id, id)
      }
      user.teacher_id = updateUserDto.teacher_id
    }

    if (updateUserDto.password) {
      user.password = await bcrypt.hash(updateUserDto.password, SALT_ROUNDS)
    }

    const saved = await this.userRepository.save(user)
    return this.toSafeUser(saved)
  }

  /** Update only the fields a user is allowed to change on their own account. */
  async updateProfile(id: number, dto: UpdateProfileDto) {
    const user = await this.findById(id)

    if (dto.full_name !== undefined) {
      user.full_name = dto.full_name.trim() || null
    }

    const saved = await this.userRepository.save(user)
    return this.toSafeUser(saved)
  }

  async changePassword(id: number, dto: ChangePasswordDto) {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :id', { id })
      .getOne()

    if (!user) {
      throw new NotFoundException('User not found')
    }

    const matches = await bcrypt.compare(dto.current_password, user.password)

    if (!matches) {
      throw new BadRequestException('Current password is incorrect')
    }

    user.password = await bcrypt.hash(dto.new_password, SALT_ROUNDS)
    await this.userRepository.save(user)

    return { message: 'Password updated successfully' }
  }

  /**
   * Used by the forgot-password flow after a valid reset token is verified.
   * No current password is required because possession of the token proves
   * control of the email address.
   */
  async setPasswordById(id: number, newPassword: string) {
    const user = await this.userRepository.findOne({ where: { id } })

    if (!user) {
      throw new NotFoundException('User not found')
    }

    user.password = await bcrypt.hash(newPassword, SALT_ROUNDS)
    await this.userRepository.save(user)

    return { message: 'Password updated successfully' }
  }

  async remove(id: number) {
    const user = await this.findById(id)
    await this.userRepository.remove(user)
    return { message: 'User deleted successfully' }
  }
}
