import { isAdminLoggedIn } from "@/lib/auth";
import { signUploadParams } from "@/lib/cloudinary";

export async function POST(request: Request) {
  if (!(await isAdminLoggedIn())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { paramsToSign } = (await request.json()) as { paramsToSign: Record<string, unknown> };
  return Response.json({ signature: signUploadParams(paramsToSign) });
}
