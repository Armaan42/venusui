import { ChessClock } from "@/registry/default/ui/chess-clock"

export const meta = {
  title: "Club blitz night",
  description: "A chess club's board page for blitz night: the pairing, the time control and the clock.",
}

// The club, players and event are made up.
export default function ClubNight() {
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-3xl">
        <p className="text-sm text-muted-foreground">Riverside Chess Club · Thursday blitz</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Round 4, board 3</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Nadia Kowalski (1714) plays White against Tom Ellery (1688). Three minutes each, plus two seconds a move.
        </p>
        <div className="mt-6 flex justify-center rounded-xl border bg-card p-5 text-card-foreground sm:p-8">
          <ChessClock minutes={3} increment={2} players={["Nadia", "Tom"]} />
        </div>
        <h2 className="mt-8 font-semibold tracking-tight">House rules</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Press the clock with the hand you moved with.</li>
          <li>An illegal move gives your opponent an extra minute.</li>
          <li>Report the result to the arbiter&apos;s table before the next round is paired.</li>
        </ul>
      </div>
    </div>
  )
}
