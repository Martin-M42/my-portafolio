import { Button } from "@mui/material";
import "./contentpage.css";
import profile from "./profile.json";
import { Skslider } from "../components/skills-slider/skslider";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import LocalPhoneIcon from "@mui/icons-material/LocalPhone";
import EmailIcon from "@mui/icons-material/Email";
import { PlanetSlot } from "../space/SpaceExplorer";

export const Contentpage = () => {
  return (
    <div className="pcontenido">
      <section className="space-portfolio-section">
      <h3 id="sectionabout" tabIndex={-1} className="sectiontitles">SOBRE MÍ</h3>
      <hr className="divisores"></hr>
      <div className="textos">
        <p>{profile.about}</p>
        <p>{profile.ai}</p>
      </div>
      <Button variant="contained" component="a" href={`${process.env.PUBLIC_URL}/CV_WalterGuevara.pdf`} download="CV_WalterGuevara.pdf">
        Mi CV
      </Button>
      <PlanetSlot index={1} />
      </section>
      <div className="sections space-portfolio-section">
        <h3 id="sectionhabilidades" tabIndex={-1} className="sectiontitles">HABILIDADES</h3>
        <hr className="divisores"></hr>
        <div id="slidertext">
          <Skslider />
        </div>
        <PlanetSlot index={2} />
      </div>
      <div className="sections space-portfolio-section">
        <h3 id="sectioneducacion" tabIndex={-1} className="sectiontitles">EDUCACIÓN</h3>
        <hr className="divisores"></hr>
        <div className="textos">
          <h2 className="educationtitle">Universidad Nacional de San Juan</h2>
          <p style={{ hyphens: "auto" }}>
            {
              "Licenciatura en Ciencias de la Computación en curso, Universidad Nacional de San Juan. Facultad de Ciencias Exactas, Físicas y Naturales (FCEFyN)."
            }
          </p>
        </div>
        <PlanetSlot index={3} />
      </div>
      <div className="sections space-portfolio-section">
        <h3 id="sectionexp" tabIndex={-1} className="sectiontitles">EXPERIENCIA</h3>
        <hr className="divisores"></hr>
        <div id="middleblock">
          <div id="leftblock">
            <h3 className="edtitles">Gobierno de San Juan</h3>
            <h4>Desarrollador Full Stack</h4>
            <h5>Enero de 2026 - actualidad</h5>
            <p>{profile.government}</p>
          </div>
          <div id="blockdivisor">
            <div className="balldiv"></div>
          </div>
          <div id="rightblock">
            <h3 className="edtitles" style={{ margin: "5px" }}>
              Destored
            </h3>
            <h4>Desarrollador de front-end</h4>
            <h5 style={{ margin: "5px" }}>Agosto de 2023 - agosto de 2024</h5>
            <p>
              Desarrollé interfaces para Aconex (turnos de clínica), A Todo Motor
              (gestión y cronometraje de competencias) y Yemas del Sol (gestión
              comercial), con React, Tailwind CSS, Material UI y React Query.
              Utilicé Insomnia, Git y GitHub como herramientas de trabajo.
            </p>
          </div>
        </div>
        <PlanetSlot index={4} />
      </div>
      <div className="contactsection space-portfolio-section">
        <h3 id="sectioncontacto" tabIndex={-1} className="sectiontitles">CONTACTO</h3>
        <hr className="divisores"></hr>
        <div className="textos" id="contactamee">
          {"Contactame!"}
        </div>
        <div className="contactcard">
          <div className="contactline">
            <HomeRoundedIcon
              sx={{
                justifySelf: "center",
                alignSelf: "center",
                backgroundColor: "white",
                opacity: 0.7,
                borderRadius: "2vw",
                borderStyle: "solid",
                borderWidth: "0.5vw",
                height: "2vw",
                width: "2vw",
              }}
            />
            <h4 style={{ marginLeft: "1.5vw" }} className="textos">
              Argentina Sanjuan
            </h4>
          </div>
          <div className="contactline">
            <LocalPhoneIcon
              sx={{
                justifySelf: "center",
                alignSelf: "center",
                backgroundColor: "white",
                opacity: 0.7,
                borderRadius: "2vw",
                borderStyle: "solid",
                borderWidth: "0.5vw",
                height: "2vw",
                width: "2vw",
              }}
            />
            <h4 style={{ marginLeft: "1.5vw" }} className="textos">
              <a className="textos" href="https://wa.link/yj88z5">
                {"+54 (264) 486 0479"}
              </a>
            </h4>
          </div>
          <div className="contactline">
            <EmailIcon
              sx={{
                justifySelf: "center",
                alignSelf: "center",
                backgroundColor: "white",
                opacity: 0.7,
                borderRadius: "2vw",
                borderStyle: "solid",
                borderWidth: "0.5vw",
                height: "2vw",
                width: "2vw",
              }}
            />
            <h4 style={{ marginLeft: "1.5vw" }} className="textos">
              <a
                className="textos"
                href="https://mail.google.com/mail/u/0/?fs=1&to=martinguevara109@gmail.com&su=Desarrollo%20Web&body=Escriba%20su%20mensaje%20aqu%C3%AD&tf=cm"
              >
                {"martinguevara109@gmail.com"}
              </a>
            </h4>
          </div>
        </div>
        <PlanetSlot index={5} />
      </div>
    </div>
  );
};
