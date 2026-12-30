import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ExampleConferenceCard, LiveFigures } from "./home-visuals";
import { SiteHeader } from "./site-chrome";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => {} }),
  usePathname: () => "/home",
}));

describe("the home page's figures", () => {
  it("shows the platform's figures only once each is worth showing", () => {
    render(<LiveFigures figures={{ conferences: 12, reviews: null, papers: 340 }} />);

    const live = screen.getByRole("region", { name: "Acadex so far" });
    expect(live).toHaveTextContent("Conferences hosted");
    expect(live).toHaveTextContent("12");
    expect(live).toHaveTextContent("340");
    expect(live).not.toHaveTextContent("Reviews done");
  });

  it("shows no figures on a new platform", () => {
    render(<LiveFigures figures={{ conferences: null, reviews: null, papers: null }} />);

    expect(screen.queryByRole("region", { name: "Acadex so far" })).toBeNull();
  });

  it("labels the sample dashboard as an example", () => {
    render(<ExampleConferenceCard />);

    expect(screen.getByText("Example conference")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /example conference dashboard/i })).toBeInTheDocument();
  });
});

describe("the public header", () => {
  it("lists Home, About us, Pricing and Contact us in that order", () => {
    render(<SiteHeader />);
    const site = screen.getByRole("navigation", { name: "Site" });
    const names = Array.from(site.querySelectorAll("a"), (link) => link.textContent);
    expect(names.slice(0, 4)).toEqual(["Home", "About us", "Pricing", "Contact us"]);
    expect(screen.getByRole("button", { name: "Open menu" })).toBeInTheDocument();
  });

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
