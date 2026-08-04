import { z } from "zod";

export const updateProfileSchema = z
    .object({

        name: z
            .string()
            .trim()
            .min(3, "Name must be at least 3 characters")
            .max(100)
            .optional(),

        email: z
            .email("Invalid email address")
            .trim()
            .toLowerCase()
            .optional(),

    })
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one field must be provided",
    );

export type UpdateProfileInput = z.infer<
    typeof updateProfileSchema
>;

export const changePasswordSchema = z
    .object({

        currentPassword: z
            .string()
            .min(1, "Current password is required"),

        newPassword: z
            .string()
            .min(8, "Password must be at least 8 characters")
            .max(100),

    })
    .refine(
        (data) =>
            data.currentPassword !== data.newPassword,
        {
            message:
                "New password must differ from the current password",
            path: ["newPassword"],
        },
    );

export type ChangePasswordInput = z.infer<
    typeof changePasswordSchema
>;

export const updateRoleSchema = z.object({
    role: z.enum(["USER", "ADMIN"]),
});

export type UpdateRoleInput = z.infer<
    typeof updateRoleSchema
>;
