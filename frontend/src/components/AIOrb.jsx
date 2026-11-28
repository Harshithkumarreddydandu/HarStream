import { FaRobot } from "react-icons/fa";
import { useNavigate } from "react-router-dom";

function AIOrb() {
  const navigate = useNavigate();

  return (
    <>
      <div
        className="orb-container"
        onClick={() => navigate("/ai")}
      >
        <div className="ring ring1"></div>
        <div className="ring ring2"></div>
        <div className="ring ring3"></div>

        <div className="orb">

          <FaRobot />

        </div>
      </div>

      <style>{`

.orb-container{

position:fixed;

bottom:35px;

right:35px;

width:95px;

height:95px;

display:flex;

justify-content:center;

align-items:center;

cursor:pointer;

z-index:99999;

}

.orb{

width:72px;

height:72px;

border-radius:50%;

display:flex;

align-items:center;

justify-content:center;

font-size:28px;

color:white;

background:

linear-gradient(
135deg,
#2563EB,
#EF4444);

box-shadow:

0 0 40px rgba(37,99,235,.5);

animation:

float 4s ease-in-out infinite;

position:relative;

z-index:10;

}

.ring{

position:absolute;

border-radius:50%;

border:1px solid rgba(255,255,255,.12);

animation:

pulse 3s infinite;

}

.ring1{

width:90px;

height:90px;

}

.ring2{

width:120px;

height:120px;

animation-delay:.8s;

}

.ring3{

width:150px;

height:150px;

animation-delay:1.6s;

}

@keyframes float{

0%{

transform:translateY(0);

}

50%{

transform:translateY(-12px);

}

100%{

transform:translateY(0);

}

}

@keyframes pulse{

0%{

transform:scale(.7);

opacity:0;

}

50%{

opacity:.4;

}

100%{

transform:scale(1.2);

opacity:0;

}

}

`}</style>
    </>
  );
}

export default AIOrb;