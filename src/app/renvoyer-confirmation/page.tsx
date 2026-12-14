import PasswordRecoveryForm from "@/components/password-recovery-form";
import type { Metadata } from "next";
export const metadata:Metadata={title:"Confirmer mon adresse e-mail",robots:{index:false,follow:false}};
export default function Page(){return <PasswordRecoveryForm confirmation/>;}
