import crypto from "crypto";

export class RandomStringService{
    generate(length: number = 8): string {
        return crypto
            .randomBytes(length)
            .toString("base64url")
            .slice(0, length);
    } 
}

export const randomStringService = new RandomStringService();