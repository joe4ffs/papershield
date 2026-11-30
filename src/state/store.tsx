import {
  createContext,
  useContext,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react';
import type { Detection } from '../privacy/types';
import type { ApprovedPayload } from '../privacy/leakCheck';
import type { Outcome } from '../ai/orchestrator';
export type Step = 'add' | 'review' | 'flight' | 'results';
export interface SessionSummary {
  id: number;
  completedAt: number;
  kind: string;
  synthetic: boolean;
}
export interface State {
  step: Step;
  raw: string;
  detections: Detection[];
  approved: ApprovedPayload[];
  outcome?: Outcome;
  patternOnly: boolean;
  incomplete: boolean;
  kind: string;
  jurisdiction: string;
  session: number;
  synthetic?: boolean;
  completedAt?: number;
  history?: SessionSummary[];
  letterDraft?: string;
  letterReviewed?: boolean;
  restoreLetter?: boolean;
  completedActions?: number[];
  approvedCurrent?: boolean;
}
const initial: State = {
  step: 'add',
  raw: '',
  detections: [],
  approved: [],
  patternOnly: true,
  incomplete: false,
  kind: 'us_healthcare_billing',
  jurisdiction: 'United States',
  session: 0,
};
export type Action =
  | { type: 'patch'; patch: Partial<State>; session?: number }
  | { type: 'clear' }
  | { type: 'new-session' };
export function reducer(state: State, action: Action): State {
  if (
    action.type === 'patch' &&
    action.session !== undefined &&
    action.session !== state.session
  )
    return state;
  if (action.type === 'new-session')
    return {
      ...initial,
      session: state.session + 1,
      history: [
        ...(state.history ?? []),
        ...(state.completedAt
          ? [
              {
                id: state.session,
                completedAt: state.completedAt,
                kind: state.kind,
                synthetic: Boolean(state.synthetic),
              },
            ]
          : []),
      ].slice(-20),
    };
  if (
    action.type === 'patch' &&
    action.patch.raw !== undefined &&
    action.patch.raw !== state.raw
  )
    return {
      ...state,
      ...action.patch,
      step: 'add',
      detections: [],
      approved: [],
      outcome: undefined,
      completedAt: undefined,
      letterDraft: undefined,
      letterReviewed: false,
      restoreLetter: true,
      completedActions: [],
      approvedCurrent: false,
    };
  if (
    action.type === 'patch' &&
    action.patch.detections !== undefined &&
    action.patch.detections !== state.detections &&
    action.patch.step === undefined
  )
    return {
      ...state,
      ...action.patch,
      step: 'flight',
      outcome: undefined,
      completedAt: undefined,
      letterDraft: undefined,
      letterReviewed: false,
      completedActions: [],
      approvedCurrent: false,
    };
  return action.type === 'clear'
    ? { ...initial, session: state.session + 1 }
    : { ...state, ...action.patch };
}
const Context = createContext<{
  state: State;
  dispatch: Dispatch<Action>;
} | null>(null);
export function Store({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  return (
    <Context.Provider value={{ state, dispatch }}>{children}</Context.Provider>
  );
}
export function useStore() {
  const value = useContext(Context);
  if (!value) throw new Error('Missing store');
  return value;
}
