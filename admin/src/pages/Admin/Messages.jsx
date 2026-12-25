import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { AdminContext } from "../../context/AdminContext";
import { apiError } from "../../context/api";
import Avatar from "../../components/Avatar";
import Icon from "../../components/Icon";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "unanswered", label: "Unanswered" },
  { key: "answered", label: "Answered" },
];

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
    const reply = (replyDraft[message._id] ?? message.reply ?? "").trim();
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

  const counts = useMemo(() => {
    const unanswered = messages.filter((message) => !message.replied).length;
    return { all: messages.length, unanswered, answered: messages.length - unanswered };
  }, [messages]);

  const filtered = messages.filter((message) => {
    if (filter === "unanswered") return !message.replied;
    if (filter === "answered") return message.replied;
    return true;
  });

  return (
    <div className="mx-auto max-w-5xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Inbox</p>
          <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">Messages</h1>
          <p className="mt-2 text-sm leading-6 text-muted">Patient enquiries sent through the contact form.</p>
        </div>
        <span className="badge badge-primary !px-3.5 !py-1.5 !text-xs tabular-nums">
          <Icon name="inbox" className="h-3.5 w-3.5" />
          {`${messages.length} total · ${counts.unanswered} unanswered`}
        </span>
      </header>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter messages">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              aria-pressed={filter === item.key}
              className={`chip ${filter === item.key ? "chip-active" : ""}`}
            >
              {item.label}
              <span
                aria-hidden="true"
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
                  filter === item.key ? "bg-on-primary/15 text-on-primary" : "bg-surface-2 text-muted"
                }`}
              >
                {counts[item.key]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-5 flex flex-col gap-4" role="status" aria-live="polite">
          {[1, 2].map((item) => (
            <div key={item} className="skeleton h-44" aria-hidden="true" />
          ))}
          <span className="sr-only">Loading messages…</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card mt-5 flex flex-col items-center px-6 py-16 text-center">
          <span className="icon-tile h-12 w-12" aria-hidden="true">
            <Icon name="inbox" className="h-5 w-5" />
          </span>
          <p className="mt-4 text-base font-semibold text-ink">No messages here</p>
          <p className="mt-1 max-w-sm text-sm leading-6 text-muted">
            {messages.length === 0
              ? "Messages sent from the contact page will appear here."
              : "Try a different filter."}
          </p>
          {messages.length > 0 && filter !== "all" && (
            <button type="button" onClick={() => setFilter("all")} className="btn-secondary mt-5">
              Show all messages
            </button>
          )}
        </div>
      ) : (
        <ul className="mt-5 flex flex-col gap-4">
          {filtered.map((message) => {
            const busy = busyId === message._id;
            const sentAt = message.date || message.createdAt;

            return (
              <li key={message._id} className="card overflow-hidden p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <Avatar name={message.name} fallback="P" className="h-11 w-11 rounded-2xl" textClass="text-sm" />
                    <div className="min-w-0">
                      <h2 className="break-words text-base font-semibold tracking-tight text-ink">{message.subject}</h2>
                      <p className="mt-0.5 break-words text-sm text-muted">
                        {message.name} <span aria-hidden="true">·</span>{" "}
                        <span className="break-all">{message.email}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <span className={`badge ${message.replied ? "badge-success" : "badge-warn"}`}>
                      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                      {message.replied ? "Answered" : "Unanswered"}
                    </span>
                    {sentAt && (
                      <span className="text-xs text-muted">{new Date(sentAt).toLocaleDateString()}</span>
                    )}
                  </div>
                </div>

                <p className="mt-4 whitespace-pre-line break-words rounded-2xl border border-line bg-surface-2/60 px-4 py-3.5 text-sm leading-6 text-ink">
                  {message.message}
                </p>

                {message.reply && (
                  <div className="mt-3 rounded-2xl border border-success-line bg-success-soft px-4 py-3.5 text-sm text-ink">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-success">
                      <Icon name="check-check" className="h-3.5 w-3.5" />
                      Reply sent
                    </p>
                    <p className="mt-2 whitespace-pre-line break-words leading-6">{message.reply}</p>
                  </div>
                )}

                <div className="mt-5 border-t border-line pt-4">
                  <label htmlFor={`reply-${message._id}`} className="label">
                    {message.replied ? "Update reply" : "Reply"}
                  </label>
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
                    <textarea
                      id={`reply-${message._id}`}
                      rows={2}
                      value={replyDraft[message._id] ?? message.reply ?? ""}
                      onChange={(event) =>
                        setReplyDraft((previous) => ({ ...previous, [message._id]: event.target.value }))
                      }
                      placeholder="Write a helpful reply…"
                      className="input min-w-0 flex-1 resize-y"
                    />
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleReply(message)}
                        disabled={busy}
                        className="btn-primary btn-sm flex-1 sm:flex-none"
                      >
                        <Icon name="send" className="h-3.5 w-3.5" />
                        {busy ? "Saving…" : "Save reply"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(message._id)}
                        disabled={busy}
                        className="btn-danger"
                      >
                        <Icon name="trash" className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default Messages;
