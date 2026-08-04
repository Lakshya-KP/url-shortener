export interface AccessTokenPayload {
    id: number;
    email: string;
    role: "USER" | "ADMIN";
    iat: number;
    exp: number;
}

export interface RefreshTokenPayload {
    id: number;
    iat: number;
    exp: number;
}