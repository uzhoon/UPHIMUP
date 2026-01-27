import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface MentorCardProps {
  mentor: {
    mentorId: string;
    mbtiType: string;
    displayName: string;
    groupName: string;
    styleTags: string[];
    matchPercent: number;
    reasons: string[];
  };
  onClick?: () => void;
  selected?: boolean;
}

export function MentorCard({ mentor, onClick, selected }: MentorCardProps) {
  return (
    <Card 
      className={cn(
        "cursor-pointer transition-all hover:border-indigo-400 hover:shadow-md active:scale-95",
        selected ? "border-indigo-500 ring-1 ring-indigo-500 bg-indigo-50/5" : "border-slate-700 bg-slate-800/50"
      )}
      onClick={onClick}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg font-bold text-slate-100">
              {mentor.displayName}
              <Badge variant="outline" className="text-xs font-normal text-slate-400 border-slate-600">
                {mentor.mbtiType}
              </Badge>
            </CardTitle>
            <CardDescription className="text-slate-400 text-xs">
              {mentor.groupName}
            </CardDescription>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-2xl font-bold text-indigo-400">{mentor.matchPercent}%</span>
            <span className="text-[10px] text-slate-500">매칭률</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {mentor.styleTags.slice(0, 4).map((tag) => (
            <Badge key={tag} variant="secondary" className="px-1.5 py-0 text-[10px] bg-slate-700 text-slate-300 hover:bg-slate-600">
              {tag}
            </Badge>
          ))}
        </div>
        
        <div className="space-y-1 rounded-md bg-slate-900/30 p-2 text-sm text-slate-300">
           {mentor.reasons.map((reason, idx) => (
             <p key={idx} className="leading-relaxed">
               • {reason}
             </p>
           ))}
        </div>
      </CardContent>
    </Card>
  );
}
