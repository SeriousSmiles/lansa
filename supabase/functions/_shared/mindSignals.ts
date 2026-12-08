/**
 * How a member approaches work, as the coach may note it: fixed labels only, never their words.
 * These are the only thing that ever leaves a coach conversation.
 */
export const COACH_SIGNALS = {
  reliable: "Dependable and consistent",
  customer_care: "Cares about guests and customers",
  team_player: "Works well with others",
  takes_initiative: "Takes initiative",
  eager_to_learn: "Eager to learn",
  calm_under_pressure: "Stays calm under pressure",
  clear_communicator: "Communicates clearly",
  leads_others: "Comfortable guiding others",
  problem_solver: "Solves problems practically",
  detail_minded: "Careful with details",
  adaptable: "Adapts to change",
  wants_stability: "Looking for a stable, long-term role",
  wants_growth: "Looking for room to grow",
  changing_careers: "Moving into a new field",
} as const;
export type CoachSignal = keyof typeof COACH_SIGNALS;
export const MAX_SIGNALS_PER_REPLY = 2;
/** A label counts toward how a member is presented only after it was noticed this many times. */
export const SIGNAL_CONFIRM_AT = 2;
