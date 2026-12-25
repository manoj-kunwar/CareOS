import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import axios from "axios";
import Messages from "../pages/Admin/Messages";
import { AdminContext } from "../context/AdminContext";
import { toast } from "react-toastify";

vi.mock("axios", () => ({ default: { get: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const messages = [
  {
    _id: "m1",
    name: "Asha Rao",
    email: "asha@example.com",
    subject: "Reschedule request",
    message: "Can I move my appointment to Friday?",
    replied: false,
    reply: "",
    date: "2026-12-10T10:00:00.000Z",
  },
  {
    _id: "m2",
    name: "Vikram Singh",
    email: "vikram@example.com",
    subject: "Receipt needed",
    message: "Please share a receipt for my last visit.",
    replied: true,
    reply: "Sent by email.",
    date: "2026-12-11T10:00:00.000Z",
  },
];

const renderMessages = () =>
  render(
    <AdminContext.Provider value={{ aToken: "admin-jwt", backendUrl: "http://api.test" }}>
      <Messages />
    </AdminContext.Provider>
  );

describe("Admin Messages", () => {
  beforeEach(() => vi.clearAllMocks());

  test("loads messages with the admin token header", async () => {
    axios.get.mockResolvedValue({ data: { success: true, messages } });
    renderMessages();

    expect(await screen.findByText("Reschedule request")).toBeInTheDocument();
    expect(screen.getByText("Receipt needed")).toBeInTheDocument();
    expect(axios.get).toHaveBeenCalledWith("http://api.test/api/contact/list", {
      headers: { atoken: "admin-jwt" },
    });
    expect(screen.getByText(/1 unanswered/)).toBeInTheDocument();
  });

  test("filters to unanswered messages", async () => {
    const user = userEvent.setup();
    axios.get.mockResolvedValue({ data: { success: true, messages } });
    renderMessages();

    await screen.findByText("Reschedule request");
    await user.click(screen.getByRole("button", { name: "Unanswered" }));

    expect(screen.getByText("Reschedule request")).toBeInTheDocument();
    expect(screen.queryByText("Receipt needed")).not.toBeInTheDocument();
  });

  test("saves an admin reply via the authenticated update endpoint", async () => {
    const user = userEvent.setup();
    axios.get.mockResolvedValue({ data: { success: true, messages } });
    axios.put.mockResolvedValue({ data: { success: true } });
    renderMessages();

    const replyBox = await screen.findByLabelText("Reply", { selector: "#reply-m1" });
    await user.type(replyBox, "Moved to Friday 10am.");
    await user.click(screen.getAllByRole("button", { name: "Save reply" })[0]);

    await waitFor(() =>
      expect(axios.put).toHaveBeenCalledWith(
        "http://api.test/api/contact/update/m1",
        { reply: "Moved to Friday 10am." },
        { headers: { atoken: "admin-jwt" } }
      )
    );
    expect(toast.success).toHaveBeenCalledWith("Reply saved");
  });

  test("deletes a message only after confirmation", async () => {
    const user = userEvent.setup();
    axios.get.mockResolvedValue({ data: { success: true, messages } });
    axios.delete.mockResolvedValue({ data: { success: true } });
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    renderMessages();

    await screen.findByText("Reschedule request");
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    expect(axios.delete).not.toHaveBeenCalled();

    confirmSpy.mockReturnValue(true);
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);

    await waitFor(() =>
      expect(axios.delete).toHaveBeenCalledWith("http://api.test/api/contact/delete/m1", {
        headers: { atoken: "admin-jwt" },
      })
    );
    await waitFor(() => expect(screen.queryByText("Reschedule request")).not.toBeInTheDocument());
  });
});
