import React, { useState } from "react";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { CVUploadArea } from "./CVUploadArea";
import { EnhancedCVAnalysisResults } from "./EnhancedCVAnalysisResults";
import { CVLoadingProgress } from "./CVLoadingProgress";
import { FileText, Sparkles, AlertTriangle, RefreshCw, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface CVUploadModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
}

type CVUploadStep = 'upload' | 'parsing' | 'results' | 'error';

export interface CVAnalysisData {
  extractedData: {
    name?: string;
    title?: string;
    summary?: string;
    skills: string[];
    experience: Array<{
      title: string;
      company: string;
      duration: string;
      description: string;
    }>;
    education: Array<{
      degree: string;
      institution: string;
      year: string;
    }>;
    contact?: {
      email?: string;
      phone?: string;
    };
  };
  suggestions: {
    skillMatches: string[];
    gapAnalysis: string[];
    improvements: string[];
    mismatchWarnings?: string[];
    confidence: number;
  };
}

export function CVUploadModal({ open, onOpenChange, onComplete }: CVUploadModalProps) {
  const [currentStep, setCurrentStep] = useState<CVUploadStep>('upload');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [analysisData, setAnalysisData] = useState<CVAnalysisData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { user } = useAuth();

  const handleFileUpload = async (file: File) => {
    setUploadedFile(file);
    setCurrentStep('parsing');

    try {
      if (!user?.id) {
        throw new Error("User not authenticated");
      }

      console.log(`Processing ${file.name} via Lovable AI`);

      // Import the CV data service and parse the CV
      const { CVDataService } = await import("@/services/cvDataService");
      const analysisResult = await CVDataService.uploadAndParseCV(file, user.id);

      // Convert to expected format
      const analysisData: CVAnalysisData = {
        extractedData: {
          name: analysisResult.extractedData.personalInfo?.name,
          title: analysisResult.extractedData.personalInfo?.title,
          summary: analysisResult.extractedData.personalInfo?.summary,
          skills: analysisResult.extractedData.skills || [],
          experience: analysisResult.extractedData.experience || [],
          education: analysisResult.extractedData.education || [],
          contact: {
            email: analysisResult.extractedData.personalInfo?.email,
            phone: analysisResult.extractedData.personalInfo?.phone,
          }
        },
        suggestions: analysisResult.suggestions
      };

      setAnalysisData(analysisData);
      setCurrentStep('results');
    } catch (error: any) {
      console.error('Error processing CV:', error);
      setErrorMessage(error?.message || 'Failed to process your CV. Please try again.');
      setCurrentStep('error');
    }
  };

  const handleApplyData = async (selectedData: Partial<CVAnalysisData['extractedData']>) => {
    try {
      // Import the CV data service
      const { CVDataService } = await import("@/services/cvDataService");

      if (!user?.id) {
        throw new Error("User not authenticated");
      }

      // Convert the data to the format expected by applyCVDataToProfile
      const convertedData: Partial<import("@/services/cvDataService").CVExtractedData> = {};

      // Map personal info
      if (selectedData.name || selectedData.title || selectedData.summary || selectedData.contact) {
        convertedData.personalInfo = {
          name: selectedData.name,
          title: selectedData.title,
          summary: selectedData.summary,
          email: selectedData.contact?.email,
          phone: selectedData.contact?.phone,
        };
      }

      // Map skills
      if (selectedData.skills) {
        convertedData.skills = selectedData.skills;
      }

      // Map experience
      if (selectedData.experience) {
        convertedData.experience = selectedData.experience.map((exp, index) => ({
          title: exp.title,
          company: exp.company,
          duration: exp.duration,
          description: exp.description,
          source: 'resume-upload',
          order_index: index,
          is_user_edited: false
        }));
      }

      // Map education
      if (selectedData.education) {
        convertedData.education = selectedData.education.map((edu, index) => ({
          degree: edu.degree,
          institution: edu.institution,
          year: edu.year,
          source: 'resume-upload',
          order_index: index,
          is_user_edited: false
        }));
      }

      await CVDataService.applyCVDataToProfile(user.id, convertedData);
      onComplete();
    } catch (error) {
      console.error('Error applying CV data:', error);
      throw error; // Re-throw to show error to user
    }
  };

  const handleSkip = () => {
    onComplete();
  };

  const resetModal = () => {
    setCurrentStep('upload');
    setUploadedFile(null);
    setAnalysisData(null);
    setErrorMessage(null);
  };

  const head = {
    upload: {
      icon: <FileText className="h-6 w-6" />,
      tone: "brand",
      title: "Upload Your CV/Resume",
      text: "Skip the blank page. Upload your CV and we'll jumpstart your profile.",
    },
    parsing: {
      icon: <Sparkles className="h-6 w-6 animate-spin" />,
      tone: "brand",
      title: "Analyzing Your CV",
      text: "Reading your file and turning it into profile content.",
    },
    results: {
      icon: <Sparkles className="h-6 w-6" />,
      tone: "brand",
      title: "Your Profile is Ready!",
      text: "We've analyzed your CV and found great content to build your profile",
    },
    error: {
      icon: <AlertTriangle className="h-6 w-6" />,
      tone: "danger",
      title: "Couldn't Read Your CV",
      text: errorMessage || "Something went wrong while processing your CV.",
    },
  }[currentStep];

  return (
    <Drawer
      open={open}
      shouldScaleBackground={false}
      onOpenChange={(isOpen) => {
        onOpenChange(isOpen);
        if (!isOpen) {
          resetModal();
        }
      }}
    >
      <DrawerContent className="cv-drawer">
        <div className="cv-drawer-head">
          <span className={`cv-drawer-badge is-${head.tone}`} aria-hidden>{head.icon}</span>
          <DrawerTitle className="cv-drawer-title">{head.title}</DrawerTitle>
          <DrawerDescription className="cv-drawer-sub">{head.text}</DrawerDescription>
          <DrawerClose asChild>
            <button type="button" className="cv-drawer-close" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </DrawerClose>
        </div>

        <div className="cv-drawer-body">
          {currentStep === 'upload' && <CVUploadArea onFileUpload={handleFileUpload} hideHeading />}

          {currentStep === 'parsing' && (
            <CVLoadingProgress fileName={uploadedFile?.name || "your-cv.pdf"} />
          )}

          {currentStep === 'error' && (
            <div className="cv-drawer-causes">
              <p className="cv-drawer-causes-label">Common causes:</p>
              <ul className="cv-drawer-causes-list">
                <li>Scanned / image-only PDFs, no selectable text</li>
                <li>Password-protected or encrypted files</li>
                <li>Very large files (over 10 MB)</li>
                <li>Corrupted or unsupported format</li>
              </ul>
            </div>
          )}

          {currentStep === 'results' && analysisData && (
            <EnhancedCVAnalysisResults
              data={analysisData}
              onApply={handleApplyData}
              onSkip={handleSkip}
            />
          )}
        </div>

        {currentStep === 'upload' && (
          <DrawerFooter className="cv-drawer-foot">
            <Button variant="outline" className="w-full h-12" onClick={handleSkip}>
              Skip for Now
            </Button>
          </DrawerFooter>
        )}

        {currentStep === 'error' && (
          <DrawerFooter className="cv-drawer-foot is-split">
            <Button onClick={resetModal} className="gap-2">
              <RefreshCw className="h-4 w-4" />
              Try Again
            </Button>
            <Button variant="outline" onClick={handleSkip}>
              Skip for Now
            </Button>
          </DrawerFooter>
        )}
      </DrawerContent>
    </Drawer>
  );
}
