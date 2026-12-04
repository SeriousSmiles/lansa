import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { LansaIcon } from "@/components/common/LansaIcon";

/** All profile resume entry points open the same document editor. */
export function ResumeBuilderButton({ className = "" }: { className?: string }) {
  const navigate = useNavigate();
  return <Button variant="outline" className={`min-h-11 gap-2 bg-primary text-primary-foreground border-primary hover:bg-primary/90 hover:text-primary-foreground ${className}`} onClick={() => navigate("/profile/resume-editor")}>
    <LansaIcon name="resume" size={20} />Resume Builder
  </Button>;
}