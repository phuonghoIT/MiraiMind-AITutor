import { redirect } from "next/navigation";

export default function HomePage() {
  // Redirect thẳng sang /chat
  redirect("/chat");
}
