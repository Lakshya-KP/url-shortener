import { userService } from "../../users/services/user.service.js";
import { jwtService } from "../../../common/services/jwt.service.js";
import { passwordService } from "../../../common/services/password.service.js";
import { User } from "@prisma/client";

export class AuthService {

    async register(name: string, email: string, password: string) {

        const user = await userService.create(name, email, password);

        const tokens = this.generateTokens(user);

        return {
            user,
            ...tokens
        }

    }

    async login(email: string, password: string) {

        const user = await userService.findByEmail(email);
        if (!user) {
            throw new Error(`User does not exists with the provided email: ${email}`)
        }

        const isPasswordCorrect = await passwordService.compare(password, user.password);
        if (!isPasswordCorrect) {
            throw new Error("Wrong Password");
        }

        const tokens = this.generateTokens(user);

        return {
            user,
            ...tokens
        }
    }

    private generateTokens(user: User) {
        const accessToken = jwtService.generateAccessToken({
            id: user.id,
            email: user.email,
            role: user.role,
        });

        const refreshToken = jwtService.generateRefreshToken({
            id: user.id,
        });

        return {
            accessToken,
            refreshToken,
        };
    }


}

export const authService = new AuthService();