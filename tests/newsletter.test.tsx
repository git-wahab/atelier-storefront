import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Newsletter from "@/components/Newsletter";

describe("sign-up form", () => {
  it("offers a labelled email field", () => {
    render(<Newsletter />);
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("type", "email");
    expect(input).toBeRequired();
  });

  it("associates the visually hidden label with the input", () => {
    const { container } = render(<Newsletter />);
    const label = container.querySelector("label");
    expect(label).toHaveAttribute("for", "nl-email");
    expect(screen.getByLabelText("Email")).toHaveAttribute("id", "nl-email");
  });

  it("prompts with a placeholder and offers autofill", () => {
    render(<Newsletter />);
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("placeholder", "Your email");
    expect(input).toHaveAttribute("autocomplete", "email");
  });

  it("offers a subscribe button", () => {
    render(<Newsletter />);
    expect(screen.getByRole("button", { name: "Subscribe" })).toBeInTheDocument();
  });
});

describe("after subscribing", () => {
  it("replaces the form with a confirmation", async () => {
    const user = userEvent.setup();
    render(<Newsletter />);
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.click(screen.getByRole("button", { name: "Subscribe" }));

    expect(screen.getByText("Thank you.")).toBeInTheDocument();
    expect(screen.getByText("You are on the list.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Email")).not.toBeInTheDocument();
  });

  it("lets a second address be added", async () => {
    const user = userEvent.setup();
    render(<Newsletter />);
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.click(screen.getByRole("button", { name: "Subscribe" }));
    await user.click(screen.getByRole("button", { name: "Add another email" }));

    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveValue("");
  });

  it("does not navigate away when submitting", async () => {
    const user = userEvent.setup();
    render(<Newsletter />);
    await user.type(screen.getByLabelText("Email"), "ada@example.com{Enter}");
    expect(screen.getByText("Thank you.")).toBeInTheDocument();
  });
});

describe("signing up through the admin's newsletter API", () => {
  const BASE = "https://admin.example.test/api/v1";
  const fetchMock = vi.fn();
  const reply = (status: number, body: unknown) =>
    ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", BASE);
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("posts the address and where it came from to POST /newsletter", async () => {
    fetchMock.mockResolvedValue(reply(201, { ok: true }));
    const user = userEvent.setup();
    render(<Newsletter source="footer" />);
    await user.type(screen.getByLabelText("Email"), " ada@example.com ");
    await user.click(screen.getByRole("button", { name: "Subscribe" }));

    expect(await screen.findByText("You are on the list.")).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${BASE}/newsletter`);
    expect(JSON.parse(init.body)).toEqual({ email: "ada@example.com", source: "footer" });
  });

  it("tags a sign-up from the homepage band by default", async () => {
    fetchMock.mockResolvedValue(reply(201, { ok: true }));
    const user = userEvent.setup();
    render(<Newsletter />);
    await user.type(screen.getByLabelText("Email"), "ada@example.com{Enter}");
    await screen.findByText("Thank you.");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).source).toBe("homepage");
  });

  it("shows the admin's reason for a rejected address and keeps the form", async () => {
    fetchMock.mockResolvedValue(
      reply(422, { message: "Invalid", errors: { email: ["The email field must be a valid email address."] } }),
    );
    const user = userEvent.setup();
    render(<Newsletter />);
    await user.type(screen.getByLabelText("Email"), "ada@example.com{Enter}");

    expect(await screen.findByRole("alert")).toHaveTextContent("The email field must be a valid email address.");
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
  });

  it("explains the rate limit, and a failed network, in words", async () => {
    fetchMock.mockResolvedValueOnce(reply(429, {}));
    const user = userEvent.setup();
    render(<Newsletter />);
    await user.type(screen.getByLabelText("Email"), "ada@example.com{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent(/wait a few minutes/);

    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    await user.click(screen.getByRole("button", { name: "Subscribe" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not sign you up. Please try again.");
  });

  it("renders a honeypot out of reach, and sends it only when filled", async () => {
    fetchMock.mockResolvedValue(reply(201, { ok: true }));
    const user = userEvent.setup();
    const { container } = render(<Newsletter />);
    const trap = container.querySelector<HTMLInputElement>('input[name="website"]')!;
    expect(trap).toHaveAttribute("tabindex", "-1");
    trap.value = "http://spam.example";
    await user.type(screen.getByLabelText("Email"), "ada@example.com{Enter}");
    await screen.findByText("Thank you.");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).website).toBe("http://spam.example");
  });
});
