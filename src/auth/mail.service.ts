import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as nodemailer from "nodemailer";

@Injectable()
export class MailService {
  private transporter;

  constructor(private config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: config.getOrThrow<string>("MAIL_USER"),
        pass: config.getOrThrow<string>("MAIL_PASS"),
      },
    });
  }

  // Tasdiqlash kodi yuborish
  async sendVerificationCode(email: string, verifyCode: string) {
    const message = {
      from: this.config.getOrThrow<string>("MAIL_FROM"),
      to: email,
      subject: "Email tasdiqlash kodi",
      text: `Sizning tasdiqlash kodingiz: ${verifyCode}`,
    };

    await this.transporter.sendMail(message);
  }

  // Parolni tiklash kodi yuborish
  async sendResetPasswordCode(email: string, resetCode: string) {
    const message = {
      from: this.config.getOrThrow<string>("MAIL_FROM"),
      to: email,
      subject: "Parolni tiklash kodi",
      text: `Sizning parolni tiklash kodingiz: ${resetCode}`,
    };

    await this.transporter.sendMail(message);
  }
}
