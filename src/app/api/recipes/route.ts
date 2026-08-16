import { z } from "zod";
import { requireHost } from "@/lib/auth";
import { createRecipe, listRecipes } from "@/lib/catalog";
import { jsonError } from "@/lib/http";

const ingredientSchema = z.object({
  name: z.string().trim().min(1),
  quantity: z.number().positive(),
  unit: z.string().trim().min(1),
  aisle: z.enum(["produce", "dairy", "meat", "pantry", "spices", "other"]),
  optional: z.boolean().optional(),
});

const bodySchema = z.object({
  title: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  instructions: z.string().trim().min(1),
  cookTimeMin: z.number().int().positive(),
  servings: z.number().int().positive(),
  cuisine: z.string().trim().min(1),
  protein: z.string().trim(),
  ingredients: z.array(ingredientSchema).min(5),
});

export async function GET() {
  try {
    await requireHost();
    return Response.json({ recipes: listRecipes() });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireHost();
    const body = bodySchema.parse(await request.json());
    const id = createRecipe(body);
    return Response.json({ id });
  } catch (error) {
    return jsonError(error);
  }
}
