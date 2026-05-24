import { redirect } from "next/navigation";

export default function RegisterPage() {
  redirect("/?auth=register&next=%2Fprojects%2Fnew");
}
