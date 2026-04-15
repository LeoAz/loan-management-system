import React from 'react';
import { History } from 'lucide-react';
import { 
  Frame, 
  FrameHeader, 
  FrameTitle, 
  FramePanel 
} from '@/components/ui/frame';
import { Button } from '@/components/ui/button';
import { formatDate } from './utils';
import type { LoanActivity } from '../../types';

interface LoanActivityTimelineProps {
  activities: LoanActivity[];
  isLoading: boolean;
  showAllActivities: boolean;
  setShowAllActivities: (show: boolean) => void;
}

export const LoanActivityTimeline: React.FC<LoanActivityTimelineProps> = ({
  activities,
  isLoading,
  showAllActivities,
  setShowAllActivities
}) => {
  const displayed = showAllActivities ? activities : activities?.slice(0, 5);

  return (
    <Frame>
      <FrameHeader>
        <FrameTitle className="flex items-center gap-2">
          <History className="h-4 w-4 text-muted-foreground" />
          Activité
        </FrameTitle>
      </FrameHeader>
      <FramePanel className="p-0">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map(i => <div key={i} className="h-12 bg-muted animate-pulse rounded" />)}
          </div>
        ) : displayed && displayed.length > 0 ? (
          <div className="divide-y">
            {displayed.map((activity) => (
              <div key={activity.id} className="p-3 hover:bg-muted/30 transition-colors">
                <div className="flex items-start justify-between gap-2 overflow-hidden">
                  <p className="text-sm font-medium break-all overflow-hidden min-w-0 flex-1">
                    {activity.description}
                  </p>
                  <span className="text-xs text-muted-foreground shrink-0 pt-0.5">
                    {formatDate(activity.created_at)}
                  </span>
                </div>
                {activity.user && (
                  <div className="flex items-center gap-1.5 mt-1.5 overflow-hidden">
                    <div className="size-4 rounded-full bg-primary/10 shrink-0 flex items-center justify-center text-[10px] font-bold text-primary uppercase">
                      {activity.user.first_name?.[0]}{activity.user.last_name?.[0]}
                    </div>
                    <span className="text-xs text-muted-foreground truncate">
                      {activity.user.first_name} {activity.user.last_name}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-muted-foreground">
            <History className="h-6 w-6 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Aucune activité</p>
          </div>
        )}
        
        {activities.length > 5 && (
          <div className="p-2 border-t">
            <Button 
              variant="ghost" 
              size="xs" 
              className="w-full text-sm"
              onClick={() => setShowAllActivities(!showAllActivities)}
            >
              {showAllActivities ? 'Voir moins' : `Voir tout (${activities.length})`}
            </Button>
          </div>
        )}
      </FramePanel>
    </Frame>
  );
};
