import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MiniDashboardVisual } from "./home-visuals";
import { SiteHeader } from "./site-chrome";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));

describe("the home page's mini dashboard", () => {
  it("shows the platform's figures only once each is worth showing", () => {
    render(<MiniDashboardVisual figures={{ conferences: 12, reviews: null, papers: 340 }} />);

    const live = screen.getByRole("region", { name: "Acadex so far" });
    expect(live).toHaveTextContent("Conferences hosted");
    expect(live).toHaveTextContent("12");
    expect(live).toHaveTextContent("340");
    expect(live).not.toHaveTextContent("Reviews done");
  });

  it("shows only the example conference on a new platform", () => {
    render(<MiniDashboardVisual figures={{ conferences: null, reviews: null, papers: null }} />);

    expect(screen.queryByRole("region", { name: "Acadex so far" })).toBeNull();
    expect(screen.getByRole("img", { name: /example conference dashboard/i })).toBeInTheDocument();
  });
});

describe("the public header", () => {
  it("offers Contact us, and the way in or back to the dashboard", () => {
    const { rerender } = render(<SiteHeader />);
    expect(screen.getByRole("link", { name: "Contact us" })).toHaveAttribute("href", "/contact");
    expect(screen.getByRole("link", { name: "Get started" })).toHaveAttribute("href", "/register");
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");

    rerender(<SiteHeader role="ORGANISER" />);
    expect(screen.getByRole("link", { name: "Your dashboard" })).toHaveAttribute(
      "href",
      "/organiser",
    );
    expect(screen.queryByRole("link", { name: "Sign in" })).toBeNull();
  });
});
