import { SignIn } from "@clerk/clerk-react";
import { AuroraBackground } from "@/components/ui/aurora-background";

const SignInPage = () => {
  return (
    <AuroraBackground>
      <div className="flex items-center justify-center min-h-screen">
        <SignIn path="/sign-in" routing="path" signUpUrl="/sign-up" />
      </div>
    </AuroraBackground>
  );
};

export default SignInPage;
