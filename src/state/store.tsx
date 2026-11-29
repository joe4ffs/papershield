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
type Action =
  | { type: 'patch'; patch: Partial<State>; session?: number }
  | { type: 'clear' };
export function reducer(state: State, action: Action): State {
  if (
    action.type === 'patch' &&
    action.session !== undefined &&
    action.session !== state.session
  )
    return state;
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
