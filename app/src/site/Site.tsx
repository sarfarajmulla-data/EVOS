import Frame from "./Frame"
import HowItWorks from "./HowItWorks"
import Landing from "./Landing"

export default function Site({ path }: { path: string }) {
  return (
    <Frame path={path}>
      {path === "/how-it-works" ? <HowItWorks /> : <Landing />}
    </Frame>
  )
}
