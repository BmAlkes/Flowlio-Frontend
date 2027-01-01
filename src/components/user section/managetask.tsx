import { Box } from "../ui/box";
import { Button } from "../ui/button";
import { Center } from "../ui/center";
import { Flex } from "../ui/flex";
import { Link } from "react-router";
import { useScrollReveal } from "@/hooks/useScrollReveal";

export const ManageTask = () => {
  const section1Ref = useScrollReveal<HTMLDivElement>({ direction: "left", distance: 50 });
  const section2Ref = useScrollReveal<HTMLDivElement>({ direction: "right", distance: 50 });
  return (
    <Box className="w-full h-full relative">
      <img
        src="/home/graydot.svg"
        alt=""
        className="z-40 size-28 absolute -top-20 right-15"
      />

      <Box className="relative z-30 overflow-hidden mt-10 px-4">
        <Box className="bg-[url(/home/manageblock1.png)] bg-cover bg-center bg-no-repeat z-10 w-full h-full absolute top-0 left-0" />

        <Flex ref={section1Ref} className="justify-center w-full mx-auto gap-4 items-center max-sm:flex-col relative z-30">
          <Center className="items-start gap-6 w-md max-sm:w-full p-2 flex-col text-5xl font-[100] max-sm:text-2xl text-white  ">
            <h2 className="text-foreground max-sm:text-center">
              <span className="text-[#F98618] font-semibold ">
                Project Management
              </span>{" "}
              That Follows the Sale
            </h2>
            <p className="text-foreground font-light text-sm drop-shadow-3xl">
              Turn a signed deal into a project with phases, tasks, owners and
              deadlines. Use Kanban or list views, templates and recurring tasks.
            </p>

            <Button
              asChild
              className="p-2 h-11 w-34 rounded-3xl bg-[#1797B9] cursor-pointer hover:bg-[#1797B9]/80"
            >
              <Link to="/how-it-works">See how it works</Link>
            </Button>
          </Center>
          <img
            src="/home/cards.svg"
            alt=""
            loading="lazy"
            className="size-130 z-40 max-sm:size-72 max-sm:mx-auto"
          />
        </Flex>
      </Box>

      <Flex className="relative z-30 w-full h-full max-sm:flex-col-reverse px-4">
        <Box className="bg-[url(/home/managelock2.png)] bg-cover bg-center bg-no-repeat z-10 w-full h-full absolute top-0 left-0" />

        <Flex ref={section2Ref} className=" justify-center w-full mx-auto gap-8 items-center max-sm:flex-col relative z-30 mb-12">
          <img
            src="/home/cards2.svg"
            alt=""
            loading="lazy"
            className="size-120 z-40 max-sm:size-72 max-sm:mx-auto"
          />
          <Center className="items-start gap-6 w-md max-sm:w-full p-2 flex-col text-5xl font-[100] max-sm:text-2xl text-white  ">
            <h2 className="text-foreground max-sm:text-center">
              A Client Portal With
              <span className="text-[#F98618] font-semibold "> Approvals</span>
            </h2>
            <p className="text-foreground font-light text-sm drop-shadow-3xl">
              Clients follow progress, review deliverables, leave comments and
              approve work in their own portal.
            </p>
            <p className="text-foreground font-light text-sm drop-shadow-3xl">
              Your team spends less time answering “any updates?”, and every
              approval stays on record with the project.
            </p>

            <Button
              asChild
              className="p-2 h-11 w-34 rounded-3xl bg-[#1797B9] cursor-pointer hover:bg-[#1797B9]/80"
            >
              <Link to="/how-it-works">See how it works</Link>
            </Button>
          </Center>
        </Flex>
      </Flex>
    </Box>
  );
};
