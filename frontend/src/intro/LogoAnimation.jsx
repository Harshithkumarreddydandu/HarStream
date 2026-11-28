function LogoAnimation() {
  return (
    <div className="hs-logo-container">

      <div className="hs-logo">

        <div className="blue"></div>

        <div className="red"></div>

        <div className="middle"></div>

      </div>

      <h1>HARSTREAM</h1>

      <p>Streaming Reimagined</p>

      <style>{`

      .hs-logo-container{

      display:flex;

      flex-direction:column;

      align-items:center;

      justify-content:center;

      }

      .hs-logo{

      position:relative;

      width:140px;

      height:140px;

      }

      .blue{

      position:absolute;

      left:18px;

      top:0;

      width:42px;

      height:140px;

      border-radius:18px;

      background:#2563EB;

      animation:leftBar 1.2s forwards;

      box-shadow:0 0 40px #2563EB;

      }

      .red{

      position:absolute;

      right:18px;

      top:0;

      width:42px;

      height:140px;

      border-radius:18px;

      background:#EF4444;

      animation:rightBar 1.2s forwards;

      box-shadow:0 0 40px #EF4444;

      }

      .middle{

      position:absolute;

      left:49px;

      width:42px;

      height:140px;

      background:linear-gradient(
      #2563EB,
      #EF4444);

      transform:skew(-18deg);

      border-radius:18px;

      opacity:0;

      animation:middleBar .8s .8s forwards;

      box-shadow:0 0 60px rgba(255,255,255,.3);

      }

      h1{

      margin-top:40px;

      color:white;

      font-size:48px;

      font-weight:900;

      letter-spacing:10px;

      }

      p{

      color:#94A3B8;

      letter-spacing:5px;

      }

      @keyframes leftBar{

      from{

      transform:
      translateY(-150px);

      opacity:0;

      }

      to{

      transform:none;

      opacity:1;

      }

      }

      @keyframes rightBar{

      from{

      transform:
      translateY(150px);

      opacity:0;

      }

      to{

      transform:none;

      opacity:1;

      }

      }

      @keyframes middleBar{

      from{

      opacity:0;

      transform:
      scale(.5)
      skew(-18deg);

      }

      to{

      opacity:1;

      transform:
      scale(1)
      skew(-18deg);

      }

      }

      `}</style>
    </div>
  );
}

export default LogoAnimation;