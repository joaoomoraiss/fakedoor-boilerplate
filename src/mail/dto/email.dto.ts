import { IsEmail } from "class-validator";
import { Buttons } from "generated/prisma/enums";

export class EmailDto {
    @IsEmail()
    address: string;
    button: Buttons;
}