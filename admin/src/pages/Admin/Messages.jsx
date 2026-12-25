import { useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { AdminContext } from "../../context/AdminContext";
import { apiError } from "../../context/api";

const Messages = () => {
  const { aToken, backendUrl } = useContext(AdminContext);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replyDraft, setReplyDraft] = useState({});
  const [busyId, setBusyId] = useState("");
  const [filter, setFilter] = useState("all");

  const getMessages = useCallback(async () => {
    try {
      const { data } = await axios.get(`${backendUrl}/api/contact/list`, {
        headers: { atoken: aToken },
      });
      if (data.success) setMessages(data.messages || []);
    } catch (error) {
      toast.error(apiError(error, "Could not load messages."));
    } finally {
      setLoading(false);
    }
  }, [aToken, backendUrl]);

  useEffect(() => {
    if (aToken) getMessages();
  }, [aToken, getMessages]);

  const handleReply = async (message) => {
    const reply = (replyDraft[message._id] || "").trim();
    if (reply.length < 2) {
      toast.error("Write a reply first.");
      return;
    }
    setBusyId(message._id);
    try {
      const { data } = await axios.put(
        `${backendUrl}/api/contact/update/${message._id}`,
        { reply },
        { headers: { atoken: aToken } }
      );
      if (data.success) {
        toast.success("Reply saved");
        setReplyDraft((previous) => ({ ...previous, [message._id]: "" }));
        getMessages();
      }
    } catch (error) {
      toast.error(apiError(error, "Could not save the reply."));
    } finally {
      setBusyId("");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this message? This cannot be undone.")) return;
    setBusyId(id);
    try {
      const { data } = await axios.delete(`${backendUrl}/api/contact/delete/${id}`, {
        headers: { atoken: aToken },
      });
      if (data.success) {
        toast.success("Message deleted");
        setMessages((previous) => previous.filter((message) => message._id !== id));
      }
    } catch (error) {
      toast.error(apiError(error, "Could not delete the message."));
    } finally {
      setBusyId("");
    }
  };

  const filtered = messages.filter((message) => {
    if (filter === "unanswered") return !message.replied;
    if (filter === "answered") return message.replied;
    return true;
  });

  return (
    <div className="mx-auto max-w-4xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Messages</h1>
          <p className="mt-1 text-sm text-muted">Patient enquiries sent through the contact form.</p>
        </div>
        <span className="rounded-full border border-primary-100 bg-primary-50 px-3.5 py-1 text-xs font-semibold text-primary">
          {`${messages.length} total · ${messages.filter((m) => !m.replied).length} unanswered`}
        </span>
      </header>

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter messages">
        {[
          { key: "all", label: "All" },
          { key: "unanswered", label: "Unanswered" },
          { key: "answered", label: "Answered" },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            aria-pressed={filter === item.key}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              filter === item.key
                ? "bg-primary text-white"
                : "border border-line bg-white text-muted hover:border-primary hover:text-primary"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-6 flex flex-col gap-3" aria-hidden="true">
          <div className="h-36 animate-pulse rounded-2xl border border-line bg-white" />
          <div className="h-36 animate-pulse rounded-2xl border border-line bg-white" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card mt-6 px-6 py-16 text-center">
          <p className="text-base font-semibold text-ink">No messages here</p>
          <p className="mt-1 text-sm text-muted">
            {messages.length === 0 ? "Messages sent from the contact page will appear here." : "Try a different filter."}
          </p>
        </div>
      ) : (
        <ul className="mt-6 flex flex-col gap-4">
          {filtered.map((message) => (
            <li key={message._id} className="card p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-ink">{message.subject}</h2>
                  <p className="mt-0.5 text-sm text-muted">
                    {message.name} · <span className="break-all">{message.email}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      message.replied ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {message.replied ? "Answered" : "Unanswered"}
                  </span>
                  <span className="text-xs text-muted">{new Date(message.date || message.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              <p className="mt-3 whitespace-pre-line break-words text-sm leading-6 text-muted">{message.message}</p>

              {message.reply && (
                <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                  <p className="text-xs font-semibold uppercase tracking-wider">Reply sent</p>
                  <p className="mt-1 whitespace-pre-line break-words">{message.reply}</p>
                </div>
              )}

              <div className="mt-4 border-t border-line pt-4">
                <label htmlFor={`reply-${message._id}`} className="label">
                  {message.replied ? "Update reply" : "Reply"}
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <textarea
                    id={`reply-${message._id}`}
                    rows={2}
                    value={replyDraft[message._id] ?? message.reply ?? ""}
                    onChange={(event) => setReplyDraft((previous) => ({ ...previous, [message._id]: event.target.value }))}
                    placeholder="Write a helpful reply…"
                    className="input min-w-0 flex-1 resize-y"
                  />
                  <div className="flex shrink-0 gap-2 sm:flex-col">
                    <button
                      type="button"
                      onClick={() => handleReply(message)}
                      disabled={busyId === message._id}
                      className="btn-primary px-4 py-2 text-xs"
                    >
                      {busyId === message._id ? "Saving…" : "Save reply"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(message._id)}
                      disabled={busyId === message._id}
                      className="inline-flex items-center justify-center rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Messages;
