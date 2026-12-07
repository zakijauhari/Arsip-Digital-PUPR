import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/dal";

/** Halaman awal: arahkan ke dashboard (bila masuk) atau login. */
export default async function HomePage() {
  const user = await getCurrentUser();
  redirect(user ? "/dashboard" : "/login");
}
