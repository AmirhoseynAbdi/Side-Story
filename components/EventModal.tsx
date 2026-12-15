
import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Agent, GameEvent, WorldNode, EventOption } from '../types';
import { audioService } from '../services/audioService';
import { CardTransition } from './CardTransition';

interface EventModalProps {
  event: GameEvent | null;
  agents: Record<string, Agent>;
  nodes: Record<string, WorldNode>;
  playerAgent?: Agent;
  onAction: (option: EventOption, event: GameEvent) => void;
  onInvalidClose?: () => void;
  isOverlayBlocked?: boolean;
  mode: 'swipe' | 'button' | 'hunter';
}

export const EventModal: React.FC<EventModalProps> = ({
  event,
  agents,
  nodes,
  playerAgent,
  onAction,
  onInvalidClose,
  isOverlayBlocked = false,
  mode,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const targetAgent = event ? agents[event.targetAgentId] : undefined;
  const location = event ? nodes[event.locationId] : undefined;

  useEffect(() => {
    if (event) {
      if (!targetAgent || !location) {
        setIsVisible(false);
        onInvalidClose?.();
        return;
      }
      setIsVisible(true);
      audioService.playUiSound('click');
    } else {
      setIsVisible(false);
    }
  }, [event, targetAgent, location, onInvalidClose]);

  if (!event || !isVisible || !targetAgent || !location) return null;

  const handleAction = (option: EventOption) => {
    const type = option.action.type;
    if (type === 'COMBAT_START' || type === 'SIEGE_START') audioService.playUiSound('error'); 
    else if (type === 'TRADE_START') audioService.playUiSound('click');
    else audioService.playUiSound('reset');
    
    onAction(option, event);
  };

  return (
    <motion.div
      data-testid="event-modal"
      initial={prefersReducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#120f0c] overflow-hidden"
    >
      <CardTransition
        event={event}
        agent={targetAgent}
        location={location}
        playerAgent={playerAgent}
        isOverlayBlocked={isOverlayBlocked}
        mode={mode}
        onAction={handleAction}
      />
    </motion.div>
  );
};
