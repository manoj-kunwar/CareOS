import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, test } from "vitest";
import SpecialityMenu from "../components/SpecialityMenu";

const renderMenu = (initialEntry = "/") =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <SpecialityMenu />
    </MemoryRouter>
  );

describe("SpecialityMenu", () => {
  test("renders a consistent icon-led directory without speciality images", () => {
    const { container } = renderMenu();

    expect(screen.getByRole("heading", { name: "Browse by speciality" })).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(13); // 12 specialities + View all doctors
    expect(screen.getByText("12 areas of care")).toBeInTheDocument();
    expect(container.querySelectorAll("img")).toHaveLength(0);

    const cardiology = screen.getByRole("link", { name: /Cardiologist/ });
    expect(within(cardiology).getByText("Heart & blood vessels")).toBeInTheDocument();
    expect(cardiology).toHaveAttribute("href", "/doctors/Cardiologist");
    expect(cardiology.querySelectorAll("svg")).toHaveLength(2); // icon + arrow
  });

  test("marks the active speciality from the route", () => {
    renderMenu("/doctors/Cardiologist");

    const active = screen.getByRole("link", { name: /Cardiologist/ });
    expect(active).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: /Neurologist/ })).not.toHaveAttribute("aria-current");
  });
});
