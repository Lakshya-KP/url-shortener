import { userRepository } from "../repositories/user.repository.js";
import { prisma } from "../../../config/prisma.js";
import { passwordService } from "../../../common/services/password.service.js";
import { ConflictError } from "../../../common/errors/ConflictError.js";

export class UserService {
    async create(name: string, email: string, password: string) {
        const existingUser = await userRepository.findByEmail(prisma, email);
        if (existingUser) {
            throw new ConflictError("User already exists");
        }

        const hashedPassword = await passwordService.hash(password);
        return userRepository.create(prisma, { name, email, password: hashedPassword })
    }

    async findById(id: number) {
        return userRepository.findById(prisma, id);
    }

    async findByEmail(email: string){
        return userRepository.findByEmail(prisma, email);
    }

    async update(id: number, data: {name?: string, email?: string}){
        return userRepository.update(prisma, id, data);
    }

    async delete(id: number){
        return userRepository.delete(prisma, id);
    }
}

export const userService = new UserService();