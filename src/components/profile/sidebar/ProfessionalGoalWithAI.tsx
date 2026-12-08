import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Pencil } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getContrastTextColor } from "@/utils/colorUtils";

interface ProfessionalGoalWithAIProps {
  goal: string;
  onUpdate?: (goal: string) => Promise<void>;
  highlightColor?: string;
  userId?: string;
}

export function ProfessionalGoalWithAI({ 
  goal,
  onUpdate,
  highlightColor = "#FF6B4A",
  userId
}: ProfessionalGoalWithAIProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedGoal, setEditedGoal] = useState(goal);
  const [isSaving, setIsSaving] = useState(false);
  const { toast: toastHook } = useToast();

  const handleSave = async () => {
    if (onUpdate) {
      setIsSaving(true);
      try {
        await onUpdate(editedGoal);
        setIsEditing(false);
      } catch (error) {
        toastHook({
          title: "Error saving changes",
          description: "Please try again later.",
          variant: "destructive",
        });
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleCancel = () => {
    setEditedGoal(goal);
    setIsEditing(false);
  };

  const textColor = highlightColor ? getContrastTextColor(highlightColor) : "#000000";

  return (
    <>
      <Card>
        <CardContent className="pt-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold" style={{ color: highlightColor }}>Professional Goal</h3>
            <div className="flex gap-2">
              {onUpdate && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 w-8 p-0" 
                  onClick={() => setIsEditing(!isEditing)}
                  style={{ color: highlightColor }}
                >
                  <Pencil className="h-4 w-4" />
                  <span className="sr-only">Edit</span>
                </Button>
              )}
            </div>
          </div>
          
          {isEditing ? (
            <div className="space-y-4">
              <Textarea 
                value={editedGoal} 
                onChange={(e) => setEditedGoal(e.target.value)}
                className="min-h-[100px]"
                placeholder="Describe your professional goal..."
              />
              <div className="flex space-x-2">
                <Button 
                  onClick={handleSave} 
                  size="sm"
                  disabled={isSaving}
                  style={{ 
                    backgroundColor: highlightColor,
                    color: textColor
                  }}
                >
                  {isSaving ? "Saving..." : "Save"}
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleCancel}
                  disabled={isSaving}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{goal || "Click edit to add your professional goal"}</p>
          )}
        </CardContent>
      </Card>
    </>
  );
}
