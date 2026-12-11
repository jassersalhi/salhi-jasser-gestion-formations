import { Body, ConflictException, Controller, Injectable, Post, UnauthorizedException } from '@nestjs/common';
import { ApiProperty, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { IsEmail, IsString, MinLength } from 'class-validator';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { Doc } from '../common/common';
import { User } from '../entities';

export class RegisterDto {
  @ApiProperty({ example: 'Sarra Ben Ali' }) @IsString() @MinLength(2) name: string;
  @ApiProperty({ example: 'sarra@univ.tn' }) @IsEmail() email: string;
  @ApiProperty({ example: 'secret123', minLength: 6 }) @IsString() @MinLength(6) password: string;
}
export class LoginDto {
  @ApiProperty({ example: 'admin@formaclub.tn' }) @IsEmail() email: string;
  @ApiProperty({ example: 'Admin123!' }) @IsString() password: string;
}

@Injectable()
export class AuthService {
  constructor(@InjectRepository(User) private users: Repository<User>, private jwt: JwtService) {}

  private sign(u: User) {
    const token = this.jwt.sign({ sub: u.id, email: u.email, name: u.name, role: u.role });
    return { token, user: { id: u.id, name: u.name, email: u.email, role: u.role } };
  }

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase();
    if (await this.users.findOne({ where: { email } })) throw new ConflictException('Cet e-mail est déjà utilisé');
    const user = await this.users.save(
      this.users.create({ name: dto.name, email, passwordHash: await bcrypt.hash(dto.password, 10), role: 'participant' }),
    );
    return this.sign(user);
  }

  async login(dto: LoginDto) {
    const user = await this.users.findOne({ where: { email: dto.email.toLowerCase() } });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash)))
      throw new UnauthorizedException('Identifiants invalides');
    return this.sign(user);
  }
}

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private service: AuthService) {}

  @Post('register')
  @Doc('Créer un compte participant', 'Crée un compte avec le rôle participant et retourne un jeton JWT.', [201, 400, 409])
  register(@Body() dto: RegisterDto) { return this.service.register(dto); }

  @Post('login')
  @Doc('Se connecter', 'Retourne un jeton JWT et le profil de l’utilisateur.', [201, 400, 401])
  login(@Body() dto: LoginDto) { return this.service.login(dto); }
}
