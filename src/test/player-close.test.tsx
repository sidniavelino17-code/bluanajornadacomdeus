import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PlayerProvider, usePlayer } from "../lib/player";
import { getSignedUrl } from "../lib/library";

vi.mock("../lib/library", () => ({
  audioPath: (_song: unknown, variant: string) =>
    variant === "fundo" ? "backing.wav" : "music.wav",
  getSignedUrl: vi.fn().mockResolvedValue("https://example.com/music.wav"),
  logPlay: vi.fn().mockResolvedValue(undefined),
}));

function Controls() {
  const p = usePlayer();
  return (
    <>
      <button
        onClick={() =>
          p.playQueue(
            [
              { id: "song", title: "Canção", audio_path: "music.wav" } as NonNullable<
                typeof p.current
              >,
            ],
            0,
            null,
          )
        }
      >
        Escolher música
      </button>
      <button
        onClick={() =>
          p.playQueue(
            [
              {
                id: "song",
                title: "Canção",
                audio_path: "music.wav",
                backing_path: "backing.wav",
              } as NonNullable<typeof p.current>,
            ],
            0,
            null,
            "fundo",
          )
        }
      >
        Tocar fundo
      </button>
      <button onClick={p.closeMiniPlayer}>Fechar</button>
      <output>
        {p.miniPlayerHidden ? "Fechado" : "Visível"} / {p.isPlaying ? "Tocando" : "Pausado"}
      </output>
      <output data-testid="variant">{p.variant}</output>
    </>
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

it("closing immediately pauses music and hides the bar; choosing the same song reveals it again", async () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    this.dispatchEvent(new Event("play"));
    return Promise.resolve();
  });
  const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    this.dispatchEvent(new Event("pause"));
  });
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  const view = render(
    <QueryClientProvider client={new QueryClient()}>
      <PlayerProvider>
        <Controls />
      </PlayerProvider>
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Escolher música" }));
  await waitFor(() => expect(screen.getByText("Visível / Tocando")).toBeInTheDocument());
  pause.mockClear();
  fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
  expect(pause).toHaveBeenCalledTimes(1);
  expect(screen.getByText("Fechado / Pausado")).toBeInTheDocument();
  const calls = play.mock.calls.length;
  fireEvent.click(screen.getByRole("button", { name: "Escolher música" }));
  await waitFor(() => expect(screen.getByText("Visível / Tocando")).toBeInTheDocument());
  expect(play.mock.calls.length).toBeGreaterThan(calls);
  view.unmount();
});

it("an explicit prayer selection starts the instrumental version", async () => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    this.dispatchEvent(new Event("play"));
    return Promise.resolve();
  });
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    this.dispatchEvent(new Event("pause"));
  });
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  const view = render(
    <QueryClientProvider client={new QueryClient()}>
      <PlayerProvider>
        <Controls />
      </PlayerProvider>
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Tocar fundo" }));
  await waitFor(() => expect(screen.getByTestId("variant")).toHaveTextContent("fundo"));
  expect(vi.mocked(getSignedUrl)).toHaveBeenCalledWith("backing.wav");
  view.unmount();
});
