import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class UpdateUserDto {
    @IsString()
    @Matches(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,10}$/,
        {
          message:
            'Password must contain 8-10 characters with at least one lowercase letter, one uppercase letter, one number, and one special character (@$!%*?&)',
        },
      )
    password?: string;
    isVerified?: boolean;
}
