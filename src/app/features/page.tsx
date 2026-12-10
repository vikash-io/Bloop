import { redirect } from "next/navigation";

export default function LegacyFeaturesRedirect() {
  redirect("/products/goofy#expressions");
}
