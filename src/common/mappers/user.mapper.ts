export function toUserResponse(user: {
    password: string;
    [key: string]: any;
}) {
    const { password, ...safeUser } = user;
    return safeUser;
}