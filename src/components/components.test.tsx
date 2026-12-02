// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { readTable } from "@/engine";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Notice } from "@/components/ui/notice";
import { Segmented } from "@/components/ui/segmented";
import { ColumnMapper } from "@/components/pages/column-mapper";

describe("Notice", () => {
  it("announces errors to screen readers and other tones politely", () => {
    const { rerender } = render(<Notice tone="error">Broke</Notice>);
    expect(screen.getByRole("alert")).toHaveTextContent("Broke");
    rerender(<Notice tone="success">Fine</Notice>);
    expect(screen.getByRole("status")).toHaveTextContent("Fine");
  });
});

describe("Button", () => {
  it("ignores clicks while loading and says it is busy", async () => {
    const onClick = vi.fn();
    render(<Button loading onClick={onClick}>Save</Button>);
    const b = screen.getByRole("button", { name: "Save" });
    expect(b).toHaveAttribute("aria-busy", "true");
    await userEvent.click(b);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("calls the handler when idle", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Go</Button>);
    await userEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("Segmented", () => {
  it("marks the active choice and reports a change", async () => {
    const onChange = vi.fn();
    render(<Segmented label="Method" value="a" options={[{ id: "a", label: "Alpha" }, { id: "b", label: "Beta" }]} onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Alpha" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: "Beta" }));
    expect(onChange).toHaveBeenCalledWith("b");
  });
});

describe("Empty", () => {
  it("states what is missing in words", () => {
    render(<Empty title="Nothing needs a check.">All decided.</Empty>);
    expect(screen.getByText("Nothing needs a check.")).toBeInTheDocument();
  });
});

describe("ColumnMapper", () => {
  const apply = vi.fn();
  const cancel = vi.fn();
  const show = (csv: string) => render(<ColumnMapper side="bank" fileName="june.csv" table={readTable(csv)} onApply={apply} onCancel={cancel} />);

  it("guesses the columns and offers to load every row", () => {
    show("Txn ID,Txn Amount,Value Date,Narration\nA,500,15/01/2026 10:00,Shop\nB,700,15/01/2026 10:05,Shop");
    expect(screen.getByText(/All 2 rows can be read/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Use these 2 rows/ })).toBeEnabled();
  });

  it("blocks loading when no row can be read, and says why", () => {
    show("id,amount,at\nA,oops,never\nB,nope,never");
    expect(screen.getByRole("alert")).toHaveTextContent(/No row could be read/);
    expect(screen.getByRole("button", { name: /Use these/ })).toBeDisabled();
  });

  it("warns about skipped rows but still allows the good ones", () => {
    show("id,amount,at\nA,500,2026-01-15 10:00\nB,oops,2026-01-15 10:01");
    expect(screen.getByText(/1 of 2 rows can’t be read/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Use these 1 rows/ })).toBeEnabled();
  });

  it("asks for the required columns when they are not recognised", () => {
    show("a,b\n1,2");
    expect(screen.getByText(/Choose which column holds the amount and the date and time/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Use these/ })).toBeDisabled();
  });

  it("hands back the parsed rows when applied", async () => {
    show("id,amount,at\nA,500,2026-01-15 10:00");
    await userEvent.click(screen.getByRole("button", { name: /Use these 1 rows/ }));
    expect(apply).toHaveBeenCalledWith([expect.objectContaining({ id: "A", amount: 50000 })]);
  });
});
