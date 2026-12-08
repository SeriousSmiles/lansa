import { PublicProfileBar } from "./SharedProfileContainer";

/** Skeleton in the shape of the public profile, so the page does not jump when it arrives. */
export function ProfileLoadingState() {
  return (
    <div className="seeker-theme pp-page" role="status" aria-label="Loading profile">
      <PublicProfileBar />
      <div className="pp-wrap">
        <div className="pp-hero">
          <div className="pp-photo-wrap"><div className="pp-photo pp-skel" /></div>
          <div className="pp-identity">
            <div className="pp-skel" style={{ width: 160, height: 14 }} />
            <div className="pp-skel" style={{ width: "70%", height: 48, marginTop: 14 }} />
            <div className="pp-skel" style={{ width: "40%", height: 20, marginTop: 14 }} />
          </div>
        </div>
      </div>
    </div>
  );
}
