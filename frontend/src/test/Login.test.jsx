import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, test, vi } from "vitest";
import axios from "axios";
import Login from "../pages/Login";
import { AppContext } from "../context/AppContext";
import { toast } from "react-toastify";

vi.mock("axios", () => ({ default: { post: vi.fn(), get: vi.fn() } }));
vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const renderLogin = (value = {}) =>
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <AppContext.Provider
        value={{ backendUrl: "http://api.test", token: "", setToken: vi.fn(), ...value }}
      >
        <Login />
      </AppContext.Provider>
    </MemoryRouter>
  );

describe("Login page", () => {
  beforeEach(() => vi.clearAllMocks());

  test("renders a single h1 and labelled fields", () => {
    renderLogin();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
  });

  test("validates email and password before calling the API", async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText("Email"), "not-an-email");
    await user.type(screen.getByLabelText("Password"), "short");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(await screen.findByText("Please enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByText("Password must be at least 8 characters.")).toBeInTheDocument();
    expect(axios.post).not.toHaveBeenCalled();
  });

  test("stores the token on a successful sign in", async () => {
    const user = userEvent.setup();
    const setToken = vi.fn();
    axios.post.mockResolvedValue({ data: { success: true, token: "jwt-token" } });
    renderLogin({ setToken });

    await user.type(screen.getByLabelText("Email"), "patient@example.com");
    await user.type(screen.getByLabelText("Password"), "correct-horse");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    await waitFor(() => expect(setToken).toHaveBeenCalledWith("jwt-token"));
    expect(axios.post).toHaveBeenCalledWith(
      "http://api.test/api/user/login",
      { email: "patient@example.com", password: "correct-horse" }
    );
  });

  test("shows the API error message when sign in fails", async () => {
    const user = userEvent.setup();
    axios.post.mockRejectedValue({ response: { data: { message: "Invalid credentials" } } });
    renderLogin();

    await user.type(screen.getByLabelText("Email"), "patient@example.com");
    await user.type(screen.getByLabelText("Password"), "wrong-password");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Invalid credentials"));
  });
});
