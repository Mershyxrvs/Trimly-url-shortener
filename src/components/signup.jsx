import {useEffect, useState} from "react";
import Error from "./error";
import {Input} from "./ui/input";
import * as Yup from "yup";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./ui/card";
import {Button} from "./ui/button";
import {useNavigate, useSearchParams} from "react-router-dom";
import {signup} from "@/db/apiAuth";
import {BeatLoader} from "react-spinners";
import useFetch from "@/hooks/use-fetch";
import {UrlState} from "@/context";
import {PALETTE} from "@/lib/theme";

const Signup = () => {
  let [searchParams] = useSearchParams();
  const longLink = searchParams.get("createNew");

  const navigate = useNavigate();

  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    profile_pic: null,
  });

  const handleInputChange = (e) => {
    const {name, value, files} = e.target;
    setFormData((prevState) => ({
      ...prevState,
      [name]: files ? files[0] : value,
    }));
  };

  const {loading, error, fn: fnSignup, data} = useFetch(signup);
  const {fetchUser} = UrlState();

  useEffect(() => {
    if (error === null && data) {
      fetchUser().finally(() => {
        navigate(`/dashboard?${longLink ? `createNew=${longLink}` : ""}`);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error, data]);

  const handleSignup = async () => {
    setErrors({});
    try {
      const schema = Yup.object().shape({
        name: Yup.string().required("Name is required"),
        email: Yup.string()
          .email("Invalid email")
          .required("Email is required"),
        password: Yup.string()
          .min(6, "Password must be at least 6 characters")
          .required("Password is required"),
        profile_pic: Yup.mixed().nullable(),
      });

      await schema.validate(formData, {abortEarly: false});
      await fnSignup(formData);
    } catch (error) {
      const newErrors = {};
      if (error?.inner) {
        error.inner.forEach((err) => {
          newErrors[err.path] = err.message;
        });

        setErrors(newErrors);
      } else {
        setErrors({api: error.message});
      }
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Signup</CardTitle>
        <CardDescription>
          Create a new account if you haven&rsquo;t already
        </CardDescription>
        {error && <Error message={error?.message} />}
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-2">
          <label
            htmlFor="name"
            className="inline-block -rotate-1 font-heading text-sm font-black uppercase tracking-widest text-max-cyan"
          >
            Name 🙋
          </label>
          <Input
            name="name"
            id="name"
            type="text"
            placeholder="Enter Name"
            onChange={handleInputChange}
          />
        </div>
        {errors.name && <Error message={errors.name} />}
        <div className="space-y-2">
          <label
            htmlFor="email"
            className="inline-block rotate-1 font-heading text-sm font-black uppercase tracking-widest text-max-yellow"
          >
            Email ⚡
          </label>
          <Input
            name="email"
            id="email"
            type="email"
            placeholder="Enter Email"
            onChange={handleInputChange}
          />
        </div>
        {errors.email && <Error message={errors.email} />}
        <div className="space-y-2">
          <label
            htmlFor="password"
            className="inline-block -rotate-1 font-heading text-sm font-black uppercase tracking-widest text-max-orange"
          >
            Password 🔒
          </label>
          <Input
            name="password"
            id="password"
            type="password"
            placeholder="Enter Password"
            onChange={handleInputChange}
          />
        </div>
        {errors.password && <Error message={errors.password} />}
        <div className="space-y-2">
          <label
            htmlFor="profile_pic"
            className="inline-block rotate-1 font-heading text-sm font-black uppercase tracking-widest text-max-magenta"
          >
            Profile Pic 📸
          </label>
          <Input
            name="profile_pic"
            id="profile_pic"
            type="file"
            accept="image/*"
            onChange={handleInputChange}
            className="h-auto rounded-3xl py-3"
          />
        </div>
        {errors.profile_pic && <Error message={errors.profile_pic} />}
      </CardContent>
      <CardFooter>
        <Button
          onClick={handleSignup}
          className="w-full"
          size="lg"
          disabled={loading}
        >
          {loading ? (
            <BeatLoader size={10} color={PALETTE.yellow} />
          ) : (
            "Create Account 🚀"
          )}
        </Button>
      </CardFooter>
    </Card>
  );
};

export default Signup;
