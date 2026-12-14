import {Button} from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {Input} from "@/components/ui/input";
import {useNavigate, useSearchParams} from "react-router-dom";
import {useEffect, useRef, useState} from "react";
import Error from "./error";
import * as yup from "yup";
import useFetch from "@/hooks/use-fetch";
import {createUrl} from "@/db/apiUrls";
import {BeatLoader} from "react-spinners";
import {UrlState} from "@/context";
import {QRCode} from "react-qrcode-logo";
import {toast} from "sonner";
import {RESERVED_CODES} from "@/db/apiUrls";
import {getShortHostLabel} from "@/lib/utils";
import {PALETTE} from "@/lib/theme";

export function CreateLink() {
  const {user} = UrlState();

  const navigate = useNavigate();
  const ref = useRef();

  let [searchParams, setSearchParams] = useSearchParams();
  const longLink = searchParams.get("createNew");

  const [errors, setErrors] = useState({});
  const [formValues, setFormValues] = useState({
    title: "",
    longUrl: longLink ? longLink : "",
    customUrl: "",
  });

  const schema = yup.object().shape({
    title: yup.string().trim().required("Title is required").max(100, "Title must be ≤100 chars"),
    longUrl: yup
      .string()
      .trim()
      .url("Must be a valid URL")
      .matches(/^https?:\/\//i, "Must start with http:// or https://")
      .required("Long URL is required"),
    customUrl: yup
      .string()
      .trim()
      .test("custom-format", "3–30 characters: letters, numbers, - or _", (value) => {
        if (!value) return true;
        return /^[a-zA-Z0-9][a-zA-Z0-9-_]{2,29}$/.test(value);
      })
      .test(
        "not-reserved",
        "That custom link is reserved",
        (value) => !value || !RESERVED_CODES.has(value.toLowerCase())
      ),
  });

  const handleChange = (e) => {
    setFormValues({
      ...formValues,
      [e.target.id]: e.target.value,
    });
  };

  const {
    loading,
    error,
    data,
    fn: fnCreateUrl,
  } = useFetch(createUrl);

  useEffect(() => {
    if (error === null && data) {
      toast.success("Short link created 🎉");
      navigate(`/link/${data[0].id}`);
    }
    if (error) {
      toast.error(error.message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error, data]);

  const createNewLink = async () => {
    setErrors({});
    try {
      await schema.validate(formValues, {abortEarly: false});

      if (!user?.id) {
        toast.error("You must be logged in — please login again");
        return;
      }

      // QR is best-effort: if canvas isn't ready, still create the link without QR
      let blob = null;
      const canvas = ref.current?.canvasRef?.current;
      if (canvas) {
        blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      } else {
        // Canvas not ready (e.g., hidden by validation) — wait a tick and retry
        for (let i = 0; i < 5; i++) {
          await new Promise((r) => setTimeout(r, 120));
          const c = ref.current?.canvasRef?.current;
          if (c) {
            blob = await new Promise((resolve) => c.toBlob(resolve, "image/png"));
            break;
          }
        }
        if (!blob) console.warn("QR canvas not ready — creating link without QR");
      }

      await fnCreateUrl({...formValues, user_id: user.id}, blob);
    } catch (e) {
      const newErrors = {};
      if (e?.inner) {
        e.inner.forEach((err) => {
          newErrors[err.path] = err.message;
        });
        setErrors(newErrors);
        // Also toast first validation error for visibility
        if (e.inner[0]?.message) toast.error(e.inner[0].message);
      } else if (e?.path) {
        setErrors({[e.path]: e.message});
        toast.error(e.message);
      } else {
        const msg = e?.message || "Validation failed";
        // Don't clobber field errors — surface as toast
        toast.error(msg);
        console.error("createLink error:", e);
      }
    }
  };

  return (
    <Dialog
      defaultOpen={longLink}
      onOpenChange={(res) => {
        if (!res) setSearchParams({});
      }}
    >
      <DialogTrigger asChild>
        <Button variant="destructive">Create New Link</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-max-magenta">Create New ✨</DialogTitle>
        </DialogHeader>
        {formValues?.longUrl && (
          <div className="flex justify-center">
            <QRCode
              ref={ref}
              size={250}
              value={formValues?.longUrl}
              bgColor={PALETTE.muted}
              fgColor={PALETTE.cyan}
            />
          </div>
        )}

        <Input
          id="title"
          placeholder="Short Link's Title"
          value={formValues.title}
          onChange={handleChange}
        />
        {errors.title && <Error message={errors.title} />}
        <Input
          id="longUrl"
          placeholder="Enter your Loooong URL"
          value={formValues.longUrl}
          onChange={handleChange}
        />
        {errors.longUrl && <Error message={errors.longUrl} />}
        <div className="flex items-center gap-2">
          <span className="shrink-0 rounded-full border-4 border-dashed border-max-purple bg-max-muted px-4 py-2.5 font-heading font-black tracking-wide text-white">
            {getShortHostLabel()}
          </span>
          <span className="text-2xl font-black text-max-yellow">/</span>
          <Input
            id="customUrl"
            placeholder="Custom Link (optional)"
            value={formValues.customUrl}
            onChange={handleChange}
          />
        </div>
        {error && <Error message={error.message} />}
        <DialogFooter className="sm:justify-start">
          <Button
            type="button"
            variant="destructive"
            onClick={createNewLink}
            disabled={loading}
          >
            {loading ? <BeatLoader size={10} color={PALETTE.yellow} /> : "Create 🚀"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
