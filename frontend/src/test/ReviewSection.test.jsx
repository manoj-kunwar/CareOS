import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import axios from "axios";
import ReviewSection from "../components/ReviewSection";
import { AppContext } from "../context/AppContext";
import { toast } from "react-toastify";

vi.mock("axios", () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const reviews = [
  {
    _id: "r1",
    patientId: "u1",
    patientName: "Asha Rao",
    rating: 5,
    comment: "Clear explanation and a calm consultation.",
    isVisible: true,
    createdAt: "2026-12-01T10:00:00.000Z",
  },
  {
    _id: "r2",
    patientId: "u2",
    patientName: "Vikram Singh",
    rating: 3,
    comment: "Good advice, short wait.",
    isVisible: true,
    createdAt: "2026-12-02T10:00:00.000Z",
  },
];

const renderSection = ({ token = "jwt", userData = { _id: "u1", name: "Asha Rao" }, onReviewChange = vi.fn() } = {}) =>
  render(
    <AppContext.Provider value={{ backendUrl: "http://api.test", token, userData }}>
      <ReviewSection doctorId="doc1" onReviewChange={onReviewChange} />
    </AppContext.Provider>
  );

describe("ReviewSection", () => {
  beforeEach(() => vi.clearAllMocks());

  test("loads and summarises reviews", async () => {
    axios.get.mockResolvedValue({ data: { success: true, reviews } });
    renderSection();

    expect(await screen.findByText("Asha Rao")).toBeInTheDocument();
    expect(screen.getByText("Vikram Singh")).toBeInTheDocument();
    expect(screen.getByText("4.0")).toBeInTheDocument();
    expect(screen.getByText(/Based on 2 reviews/)).toBeInTheDocument();
    expect(axios.get).toHaveBeenCalledWith("http://api.test/api/reviews/doc1");
  });

  test("only the review owner sees edit and delete controls", async () => {
    axios.get.mockResolvedValue({ data: { success: true, reviews } });
    renderSection();

    await screen.findByText("Asha Rao");
    expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Delete" })).toHaveLength(1);
  });

  test("signed-out visitors are asked to sign in and cannot open the form", async () => {
    axios.get.mockResolvedValue({ data: { success: true, reviews: [] } });
    renderSection({ token: "", userData: null });

    expect(await screen.findByText("Sign in to leave a review.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Write a review" })).not.toBeInTheDocument();
  });

  test("submits a new review with the patient token and notifies the parent", async () => {
    const user = userEvent.setup();
    const onReviewChange = vi.fn();
    axios.get.mockResolvedValue({ data: { success: true, reviews: [] } });
    const created = {
      _id: "r3",
      patientId: "u1",
      patientName: "Asha Rao",
      rating: 4,
      comment: "Very helpful consultation.",
      createdAt: "2026-12-20T10:00:00.000Z",
    };
    axios.post.mockResolvedValue({ data: { success: true, message: "Review added", review: created } });
    renderSection({ onReviewChange });

    await user.click(await screen.findByRole("button", { name: "Write a review" }));

    // Submitting without stars is rejected client-side.
    await user.click(screen.getByRole("button", { name: "Submit review" }));
    expect(toast.error).toHaveBeenCalledWith("Please choose a star rating first.");
    expect(axios.post).not.toHaveBeenCalled();

    await user.click(screen.getByRole("radio", { name: "Rate 4 stars" }));
    await user.type(screen.getByLabelText("Comment"), "Very helpful consultation.");
    await user.click(screen.getByRole("button", { name: "Submit review" }));

    await waitFor(() =>
      expect(axios.post).toHaveBeenCalledWith(
        "http://api.test/api/reviews/add",
        { rating: 4, comment: "Very helpful consultation.", doctorId: "doc1", patientName: "Asha Rao" },
        { headers: { token: "jwt" } }
      )
    );
    expect(await screen.findByText("Very helpful consultation.")).toBeInTheDocument();
    expect(onReviewChange).toHaveBeenCalled();
  });
});
