import { SignUp } from "@clerk/clerk-react";
import { AuroraBackground } from "@/components/ui/aurora-background";

const SignUpPage = () => {
  return (
    <AuroraBackground>
      <div className="flex items-center justify-center min-h-screen">
        <SignUp path="/sign-up" routing="path" signInUrl="/sign-in" />
      </div>
    </AuroraBackground>
  );
};

export default SignUpPage;
