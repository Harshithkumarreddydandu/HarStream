import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaSearch,
  FaRobot,
  FaMicrophone,
  FaArrowRight,
} from "react-icons/fa";
import {
  LANGUAGE_OPTIONS,
  getPreferredLanguage,
  setPreferredLanguage,
} from "../utils/language";

function SearchBar() {
  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState(getPreferredLanguage());
  const navigate = useNavigate();

  const handleSearch = () => {
    if (!search.trim()) return;
    setPreferredLanguage(language);
    navigate(`/ai?prompt=${encodeURIComponent(search.trim())}&lang=${encodeURIComponent(language)}`);
  };

  const handleChipClick = (value) => {
    setSearch(value);
    setPreferredLanguage(language);
    navigate(`/ai?prompt=${encodeURIComponent(value)}&lang=${encodeURIComponent(language)}`);
  };

  const handleLanguageChange = (event) => {
    const selected = event.target.value;
    setLanguage(selected);
    setPreferredLanguage(selected);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSearch();
    }
  };

  return (
    <div className="hs-search">

      <div className="blur-circle blue"></div>
      <div className="blur-circle red"></div>

      <div className="header">

        <div className="ai-icon">
          <FaRobot />
        </div>

        <div>

          <h2>Har AI Command</h2>

          <p>
            Describe any movie, mood or genre naturally.
          </p>

        </div>

      </div>

      <div className="search-box">

        <FaSearch className="search-icon"/>

        <input
          value={search}
          onChange={(e)=>setSearch(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Try 'Telugu love movies' or 'mind bending movies with amazing visuals'"
        />

        <select
          value={language}
          onChange={handleLanguageChange}
          className="language-dropdown"
        >
          {LANGUAGE_OPTIONS.map((option) => (
            <option key={option.code} value={option.code}>
              {option.label}
            </option>
          ))}
        </select>

        <button type="button" onClick={handleSearch}>
          <FaMicrophone />
        </button>

        <button type="button" className="go" onClick={handleSearch}>
          <FaArrowRight />
        </button>

      </div>

      <div className="chips">

        <button type="button" onClick={() => handleChipClick("Trending movies")}>🔥 Trending</button>

        <button type="button" onClick={() => handleChipClick("AI picks for tonight")}>🤖 AI Picks</button>

        <button type="button" onClick={() => handleChipClick("Mind bending sci-fi")}>🧠 Mind Bending</button>

        <button type="button" onClick={() => handleChipClick("Telugu love movies")}>💘 Telugu Love</button>

        <button type="button" onClick={() => handleChipClick("Romantic movie night")}>❤️ Romantic</button>

        <button type="button" onClick={() => handleChipClick("Epic science fiction")}>🚀 Sci-Fi</button>

        <button type="button" onClick={() => handleChipClick("Best comedy films")}>😄 Comedy</button>

      </div>

<style>{`

.hs-search{

position:relative;

overflow:hidden;

padding:45px;

margin-top:30px;

border-radius:34px;

background:

linear-gradient(
145deg,
rgba(19,34,56,.95),
rgba(8,17,31,.95));

border:

1px solid rgba(255,255,255,.07);

box-shadow:

0 25px 80px rgba(0,0,0,.45);

}

.blur-circle{

position:absolute;

width:280px;

height:280px;

border-radius:50%;

filter:blur(120px);

opacity:.25;

pointer-events:none;

}

.blue{

top:-120px;

left:-100px;

background:#2563EB;

}

.red{

bottom:-100px;

right:-80px;

background:#EF4444;

}

.header{

display:flex;

align-items:center;

gap:25px;

margin-bottom:35px;

position:relative;

z-index:5;

}

.ai-icon{

width:78px;

height:78px;

border-radius:24px;

display:flex;

align-items:center;

justify-content:center;

font-size:34px;

background:

linear-gradient(
135deg,
#2563EB,
#EF4444);

color:white;

box-shadow:

0 0 35px rgba(37,99,235,.4);

}

.header h2{

color:white;

font-size:34px;

font-weight:800;

margin:0;

}

.header p{

color:#9FB3C8;

margin-top:6px;

}

.search-box{

display:flex;

align-items:center;

background:

rgba(255,255,255,.05);

border:

1px solid rgba(255,255,255,.08);

border-radius:20px;

padding:8px;

}

.search-box input{

flex:1;

background:none;

border:none;

outline:none;

padding:18px;

font-size:17px;

color:white;

}

.search-box input::placeholder{

color:#8FA5BE;

}

.search-icon{

margin-left:18px;

color:#60A5FA;

font-size:20px;

}

.search-box button{

width:54px;

height:54px;

border:none;

border-radius:18px;

margin-left:10px;

background:

rgba(255,255,255,.05);

color:white;

transition:.3s;

}

.search-box button:hover{

background:#2563EB;

}

.language-dropdown{
  min-width: 140px;
  border: none;
  border-radius: 16px;
  background: rgba(255,255,255,.08);
  color: white;
  padding: 12px 14px;
  margin-left: 12px;
  outline: none;
  font-size: 15px;
}

.language-dropdown option {
  background: #0b1629;
  color: white;
}

.go{

background:

linear-gradient(
135deg,
#2563EB,
#EF4444)!important;

}

.chips{

margin-top:28px;

display:flex;

gap:12px;

flex-wrap:wrap;

}

.chips button{

border:none;

padding:12px 22px;

border-radius:40px;

background:

rgba(255,255,255,.05);

color:white;

transition:.3s;

font-weight:600;

}

.chips button:hover{

background:#2563EB;

transform:translateY(-3px);

}

`}</style>

    </div>
  );
}

export default SearchBar;