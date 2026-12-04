import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(80, "Full name is too long"),
  email: z.string().trim().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password is too long"),
  phone: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || /^[+\d\s()-]{7,20}$/.test(val),
      "Enter a valid phone number"
    ),
  location: z.string().trim().max(120).optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const listingSchema = z.object({
  title: z
    .string()
    .trim()
    .min(4, "Material name must be at least 4 characters")
    .max(120, "Material name cannot exceed 120 characters"),
  description: z
    .string()
    .trim()
    .min(15, "Provide a helpful description (at least 15 characters)")
    .max(2000, "Description is too long"),
  categoryId: z.string().min(1, "Please select a category"),
  condition: z.enum([
    "Brand New",
    "Unused Surplus",
    "Slightly Used",
    "Reusable",
  ]),
  price: z.coerce
    .number()
    .min(1, "Selling price must be greater than 0")
    .max(10000000, "Price is unrealistically high"),
  originalPrice: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
    z.number().min(1, "Original price must be positive").optional()
  ),
  quantity: z.coerce
    .number()
    .min(0.1, "Quantity must be greater than 0")
    .max(100000, "Quantity is too large"),
  unit: z
    .string()
    .trim()
    .min(1, "Unit of measurement is required")
    .max(30, "Unit name is too long"),
  location: z
    .string()
    .trim()
    .min(3, "General neighborhood or area name is required")
    .max(120),
  latitude: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number().min(-90).max(90).nullable()
  ),
  longitude: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number().min(-180).max(180).nullable()
  ),
  deliveryMode: z.enum(["pickup_only", "delivery_only", "both"]),
  deliveryFee: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
    z.number().min(0, "Delivery fee cannot be negative").optional()
  ),
  pickupInstructions: z.string().trim().max(500).optional(),
  estimatedWeightKg: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
    z.number().min(0).optional()
  ),
});

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(80),
  phone: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || /^[+\d\s()-]{7,20}$/.test(val),
      "Enter a valid phone number"
    ),
  location: z.string().trim().max(120).optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
});

export const reportSchema = z.object({
  reason: z.string().min(3, "Select a reason for reporting"),
  details: z.string().trim().max(1000).optional(),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .min(5, "Write a short review (at least 5 characters)")
    .max(800),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required").max(60),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens"),
  description: z.string().trim().max(240).optional(),
  icon: z.string().trim().max(40).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ListingInput = z.infer<typeof listingSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type ReportInput = z.infer<typeof reportSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
export type CategoryInput = z.infer<typeof categorySchema>;
