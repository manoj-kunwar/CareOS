import Header from "../components/Header";
import SpecialityMenu from "../components/SpecialityMenu";
import TopDoctors from "../components/TopDoctors";
import Banner from "../components/Banner";

const Home = () => {
  return (
    <div className="bg-canvas">
      <Header />

      <div className="container-page">
        <SpecialityMenu />
        <TopDoctors />
      </div>

      <Banner />
    </div>
  );
};

export default Home;
