import React from 'react';
import { Button } from "@/components/ui/button";
import { LansaIcon } from "@/components/common/LansaIcon";
import { useNavigate } from "react-router-dom";
import { ProfileDataReturn } from "@/hooks/profile/profileTypes";

interface PDFDownloadButtonProps {
  profileData: ProfileDataReturn;
  variant?: "primary" | "outline" | "ghost" | "link" | "google" | "contrast";
  size?: "sm" | "lg" | "icon";
  style?: React.CSSProperties;
  className?: string;
  fullWidth?: boolean;
  children?: React.ReactNode;
}

export function PDFDownloadButton({ 
  profileData, 
  variant = "outline", 
  size = "sm",
  style,
  className = "",
  fullWidth = false,
  children 
}: PDFDownloadButtonProps) {
  const navigate = useNavigate();
  return (
      <Button 
        onClick={() => navigate("/profile/resume-editor")}
        variant={variant} 
        size={size}
        style={style}
        className={`${fullWidth ? 'w-full' : ''} ${className}`}
      >
        {children || (
          <>
            <LansaIcon name="resume" className="mr-2" size={20} />
            Resume Builder
          </>
        )}
      </Button>
  );
}