import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import PolicyLink from "@/components/PolicyDialog";
import CheckoutLayout from "@/app/checkout/layout";
import { brandName, contact } from "@/lib/config";
import { getPolicy } from "@/lib/policies";

describe("PolicyLink", () => {
  it("opens nothing until it is clicked", () => {
    render(<PolicyLink policy="privacy">Privacy</PolicyLink>);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens the privacy policy, with every section and the shop's own details", async () => {
    const user = userEvent.setup();
    render(<PolicyLink policy="privacy">Privacy</PolicyLink>);
    await user.click(screen.getByRole("button", { name: "Privacy" }));

    const dialog = screen.getByRole("dialog", { name: "Privacy policy" });
    const doc = getPolicy("privacy", { brand: brandName, email: contact.email });
    for (const s of doc.sections) {
      expect(within(dialog).getByRole("heading", { level: 3, name: s.heading })).toBeInTheDocument();
    }
    expect(within(dialog).getByText(new RegExp(brandName))).toBeInTheDocument();
    expect(within(dialog).getByText(new RegExp(contact.email.replace(/[[\]]/g, "\\$&")))).toBeInTheDocument();
  });

  it("opens the terms from its own button", async () => {
    const user = userEvent.setup();
    render(<PolicyLink policy="terms">Terms</PolicyLink>);
    await user.click(screen.getByRole("button", { name: "Terms" }));
    expect(screen.getByRole("dialog", { name: "Terms and conditions" })).toBeInTheDocument();
  });

  it("closes from its Close button and hands focus back to the button that opened it", async () => {
    const user = userEvent.setup();
    render(<PolicyLink policy="terms">Terms</PolicyLink>);
    const trigger = screen.getByRole("button", { name: "Terms" });
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("stops the page scrolling while open, and restores it on close", async () => {
    const user = userEvent.setup();
    render(<PolicyLink policy="privacy">Privacy</PolicyLink>);
    await user.click(screen.getByRole("button", { name: "Privacy" }));
    expect(document.documentElement.style.overflow).toBe("hidden");
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("leaves out the email sentence's address when the admin has none", () => {
    const doc = getPolicy("terms", { brand: brandName, email: "" });
    const last = doc.sections.at(-1)!.body.at(-1)!;
    expect(last).toBe("Write to us through the contact form on our Help page.");
  });
});

describe("CheckoutLayout policies", () => {
  it("opens the privacy policy and the terms from the checkout footer", async () => {
    const user = userEvent.setup();
    render(<CheckoutLayout><p>content</p></CheckoutLayout>);
    await user.click(screen.getByRole("button", { name: "Privacy policy" }));
    expect(screen.getByRole("dialog", { name: "Privacy policy" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close" }));
    await user.click(screen.getByRole("button", { name: "Terms and conditions" }));
    expect(screen.getByRole("dialog", { name: "Terms and conditions" })).toBeInTheDocument();
  });

  it("keeps the refund policy as a placeholder", () => {
    render(<CheckoutLayout><p>content</p></CheckoutLayout>);
    expect(screen.getByText("[REFUND POLICY]")).toBeInTheDocument();
  });
});
