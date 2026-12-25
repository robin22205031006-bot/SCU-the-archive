import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

afterEach(cleanup);

describe("ConfirmDialog", () => {
  it("renders title, description, and calls onConfirm when clicked", async () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Reset settings?"
        description="This resets saved defaults."
        confirmLabel="Reset now"
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByText("Reset settings?")).toBeInTheDocument();
    expect(screen.getByText("This resets saved defaults.")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("confirm-dialog-action"));
    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1));
  });

  it("blocks confirmation until requireConfirmText matches exactly", async () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Clear local draft?"
        requireConfirmText="CLEAR"
        confirmLabel="Clear"
        onConfirm={onConfirm}
      />,
    );

    const action = screen.getByTestId("confirm-dialog-action");
    const input = screen.getByTestId("confirm-dialog-input");

    expect(action).toBeDisabled();
    fireEvent.change(input, { target: { value: "clear" } });
    expect(action).toBeDisabled();

    fireEvent.change(input, { target: { value: "CLEAR" } });
    expect(action).not.toBeDisabled();

    fireEvent.click(action);
    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1));
  });

  it("disables cancel and action while busy", () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Deleting event"
        busy
        busyLabel="Deleting…"
        onConfirm={() => {}}
      />,
    );

    expect(screen.getByTestId("confirm-dialog-action")).toBeDisabled();
    expect(screen.getByTestId("confirm-dialog-action")).toHaveTextContent("Deleting…");
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
  });
});
