export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const port = process.env.PORT || "8080";
  console.log(`Let Hannan Cook is ready on port ${port}`);
  console.log("Share http://<lan-ip>:8080 on Wi-Fi, or the Tailscale URL on the admin screen when you are away.");
}
