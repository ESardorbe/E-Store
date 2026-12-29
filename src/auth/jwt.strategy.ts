import { Injectable, UnauthorizedException } from "@nestjs/common"
import { ConfigService } from "@nestjs/config"
import { PassportStrategy } from "@nestjs/passport"
import { ExtractJwt, Strategy } from "passport-jwt"
import  { JwtPayload } from "./jwt-payload.interface"
import { InjectModel } from "@nestjs/mongoose"
import  { Model } from "mongoose"
import { User,  UserDocument } from "./schemas/user.schema"

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, "jwt") {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    config: ConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>("JWT_SECRET_KEY"),
    })
  }

  async validate(payload: JwtPayload) {
    const { sub } = payload

    const user = await this.userModel.findById(sub).exec()

    if (!user || user.isLogOut) {
      throw new UnauthorizedException("Please log in to access this resource")
    }

    return {
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
      isVerify: payload.isVerify,
    }
  }
}
